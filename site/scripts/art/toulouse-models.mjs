// Draws Toulouse's detailed landmarks: the Pont Neuf, the Pont Saint-Pierre, the Pont des Catalans, the Donjon behind the Capitole, the cathedral, Saint-Sernin, the garden of Place Wilson, and the square of the Capitole with its two long fronts.
//   node site/scripts/art/toulouse-models.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as neuf, it does only that one. Run all of it again after "npm run new", which takes the models off the map, and then "npm run roads".
// Lines, widths and heights are measured from IGN's LiDAR HD surface model (Licence Ouverte 2.0), and piers stand where OpenStreetMap (ODbL) has them. Arches, ornaments and colors are estimated from openly licensed photos.
import fs from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { bow, box, grow, lift, masonry as plainMasonry, sides } from "./masonry.mjs";
import { along as read } from "./tools.mjs";

const folder = process.argv[2]; if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
const only = process.argv[3], BY = process.env.BY; if (!BY) { console.error("Set BY to your GitHub username"); process.exit(1); }
const PLACE = new URL("../../../places/fr/toulouse", import.meta.url).pathname, json = (f) => JSON.parse(fs.readFileSync(`${PLACE}/${f}.json`, "utf8"));
const { PI, cos, sin, hypot, abs, sqrt, max, min, atan2 } = Math, K = 111320, { center } = json("place"), { hills } = json("scene");
const SCAN = "https://www.data.gouv.fr/datasets/mns-lidar-hd";
/** Meters east and north of a spot, and the other way around. */
const from = ([la, lo]) => ([a, b]) => [(b - lo) * K * cos((la * PI) / 180), (a - la) * K];
const spot = ([la, lo], [x, y]) => [+(la + y / K).toFixed(6), +(lo + x / (K * cos((la * PI) / 180))).toFixed(6)];
/** The height above the sea that the map gives a spot. */
const sea = (at) => { const [x, y] = from(center)(at); return groundFrom(hills)([x * 2, y * 2]) + hills.low; };
/** The shared tools, with bars whose faces point outward, as in bordeaux.mjs. */
function masonry() {
  const k = plainMasonry(), { s } = k, unit = (v) => { const l = hypot(...v); return v.map((q) => q / l); }, cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  s.bar = (m, a, b, w, h = w) => {
    const d = unit(b.map((v, i) => v - a[i])), side = unit(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d), at = (p, i, j) => p.map((v, n) => v + (side[n] * i * w) / 2 + (up[n] * j * h) / 2), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    c.forEach(([i, j], n) => { const [x, y] = c[(n + 1) % 4]; s.quad(m, at(a, x, y), at(a, i, j), at(b, i, j), at(b, x, y)); });
    s.quad(m, ...[...c].reverse().map(([i, j]) => at(b, i, j))); s.quad(m, ...c.map(([i, j]) => at(a, i, j)));
  };
  return k;
}
async function save(k, id, name, building, at, notes, o = {}) {
  notes = `Drawn in code by site/scripts/art/toulouse-models.mjs. ${notes}`; if (notes.length > 600) throw new Error(`${id}: the notes have ${notes.length} characters`);
  const file = `${folder}/${id}.glb`; fs.writeFileSync(file, k.save()); if (process.env.DRAFT) return console.log(id, "drawn");
  await addLandmark(PLACE, file, { id, name, building, at, by: BY, credit: "IGN, LiDAR HD surface model", source: SCAN, license: "CC-BY-4.0", ...o, notes }, console.log);
}
/** A line over the river: `u` meters along it, `d` meters to its left, and heights above the sea. The model stands at `H` above the map's zero. */
function river(a, b, deck, H) {
  const [x, y] = from(a)(b), long = hypot(x, y), at = spot(a, [x / 2, y / 2]), turn = (atan2(y, x) * 180) / PI, D = (u) => read(deck, u), Y = (z) => z - hills.low - H, p = (u, d, z) => [u - long / 2, Y(z), -d];
  const place = (u) => spot(a, [(x * u) / long, (y * u) / long]), past = (u, m = 0.1) => [...place(u), +(sea(place(u)) - hills.low + m).toFixed(2)];
  // The map's ground is smoothed over the quays, so the road eases down to it past both ends.
  const road = [past(-14), ...deck.filter(([u]) => u >= 0 && u <= long).map(([u, z]) => [...place(u), +(z - hills.low).toFixed(2)]), past(long + 14)];
  return { long, at, turn, D, Y, p, road: (width) => ({ height: H, width, ends: [place(0), place(long)], along: road }) };
}
const BRICK = "brick #a8654b", STONE = "ashlar #d3bf98", PALE = "stone #dccba8", WORN = "ashlar #bda983", SLATE = "slate #565d65", IRON = "metal #2f3536", GLASS = "glass #46525c", ROAD = "stone #8f8a7f";

const TILE = "tile #ab6a4c", DOOR = "wood #7a2f28", ROSY = "brick #ae6a50";
/** A wall opening with glass set back in it and a stone frame. Taller than round makes it pointed. `bars` adds upright stone bars. */
const light = (k, f, u, y0, y1, w, o = {}) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep: o.deep ?? 0.45, arch: true, rise: o.rise ?? w / 2, side: o.frame ?? STONE, fill: (h, e) => { k.pane(o.glass ?? GLASS, f, h.u0, h.u1, h.y0, h.y1, e); for (let i = 1; i <= (o.bars ?? 0); i++) { const x = h.u0 + (w * i) / (o.bars + 1); k.block(STONE, f, x - 0.09, x + 0.09, h.y0, h.y1 - (o.rise ?? w / 2) * 0.45, e, e + 0.2); } } });
/** An arched band of stone around an opening. */
const frame = (k, m, f, u, y0, y1, w, rise, wide, d) => { const n = 12, top = y1 - rise, run = (r, h) => [[-r, y0], ...Array.from({ length: n + 1 }, (_, i) => { const [a, b] = bow(r, h, i / n); return [a, top + b]; }), [r, y0]], a = run(w / 2, rise), b = run(w / 2 + wide, rise + wide); for (let i = 0; i + 1 < a.length; i++) { const q = (v, e) => f.at(u + v[0], v[1], e); k.s.quad(m, q(b[i + 1], d), q(b[i], d), q(a[i], d), q(a[i + 1], d)); k.s.quad(m, q(b[i], 0), q(b[i], d), q(b[i + 1], d), q(b[i + 1], 0)); } };
/** A tiled roof with two slopes over a box, its ridge along x or y at `at`, and brick gables at both ends. */
const pitched = (k, [x0, x1, y0, y1], eave, top, along, at, o = {}) => { const { s } = k, e = o.over ?? 0.5, P = (x, y, z) => [x, z, -y], m = o.tile ?? TILE, wall = o.wall ?? BRICK, [g0, g1] = o.ends ?? [e * 0.6, e * 0.6];
  if (along === "x") { const fall = (d) => (e * (top - eave)) / d, lo0 = eave - fall(at - y0), lo1 = eave - fall(y1 - at), a = x0 - g0, b = x1 + g1; s.quad(m, P(a, y0 - e, lo0), P(b, y0 - e, lo0), P(b, at, top), P(a, at, top)); s.quad(m, P(b, y1 + e, lo1), P(a, y1 + e, lo1), P(a, at, top), P(b, at, top)); if (o.gable !== false) { s.tri(wall, P(x0, y1, eave), P(x0, y0, eave), P(x0, at, top)); s.tri(wall, P(x1, y0, eave), P(x1, y1, eave), P(x1, at, top)); } s.quad(m, P(a, y0 - e, lo0 - 0.02), P(a, y1 + e, lo1 - 0.02), P(b, y1 + e, lo1 - 0.02), P(b, y0 - e, lo0 - 0.02)); }
  else { const fall = (d) => (e * (top - eave)) / d, lo0 = eave - fall(at - x0), lo1 = eave - fall(x1 - at), a = y0 - g0, b = y1 + g1; s.quad(m, P(x0 - e, b, lo0), P(x0 - e, a, lo0), P(at, a, top), P(at, b, top)); s.quad(m, P(x1 + e, a, lo1), P(x1 + e, b, lo1), P(at, b, top), P(at, a, top)); if (o.gable !== false) { s.tri(wall, P(x0, y0, eave), P(x1, y0, eave), P(at, y0, top)); s.tri(wall, P(x1, y1, eave), P(x0, y1, eave), P(at, y1, top)); } s.quad(m, P(x0 - e, a, lo0 - 0.02), P(x0 - e, b, lo0 - 0.02), P(x1 + e, b, lo1 - 0.02), P(x1 + e, a, lo1 - 0.02)); } };
/** A roof with one slope: a height for each corner of a plan. */
const shed = (k, plan, heights, m = TILE) => { const v = plan.map(([x, y], i) => [x, heights[i], -y]); for (let i = 1; i + 1 < v.length; i++) k.s.tri(m, v[0], v[i], v[i + 1]); };
/** Part of a round wall, from angle `a` to `b` in degrees, as a plan that closes at its middle. */
const arcPlan = (x, y, r, a, b, n) => [...Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * PI) / 180; return [x + r * cos(t), y + r * sin(t)]; })];

const WORK = {
  /** Seven uneven arches of brick and stone, with a round opening through every pier. */
  async neuf() {
    // Heights of the road from the old town to Saint-Cyprien, measured in the scan every eight meters.
    const deck = [[-4, 144.9], [12, 145.3], [28, 145.6], [44, 146], [60, 146.3], [76, 146.7], [92, 146.95], [100, 146.9], [108, 146.7], [124, 146], [140, 145.3], [156, 144.7], [172, 144], [188, 143.4], [204, 142.8], [224, 142]];
    const B = river([43.599595, 1.440430], [43.599094, 1.437736], deck, 21.5), { long, D, p } = B, k = masonry(), { s } = k, w = 10.2, WATER = 132.4, SPRING = 133.6;
    // Each pier: its middle, half its width at the water, and how far its noses reach left and right.
    const PIERS = [[35.2, 5.4], [75.4, 5.8], [117.2, 4.4], [153.6, 3.9], [182.7, 3.75], [205.8, 3.7]], edges = [6, ...PIERS.flatMap(([u, r]) => [u - r, u + r]), long - 1.5];
    const face = (m, e, a, b, lo0, lo1, hi0, hi1, d = w) => { if (hi0 - lo0 < 0.01 && hi1 - lo1 < 0.01) return; const v = [p(a, -e * d, lo0), p(b, -e * d, lo1), p(b, -e * d, hi1), p(a, -e * d, hi0)]; s.quad(m, ...(e > 0 ? v : [v[1], v[0], v[3], v[2]])); };
    const under = (m, a, b, z0, z1, d = w) => s.quad(m, p(a, -d, z0), p(a, d, z0), p(b, d, z1), p(b, -d, z1));
    const top = (u) => D(u) - 0.2;
    for (let i = 0; i < 7; i++) {
      const u0 = edges[2 * i], u1 = edges[2 * i + 1], mid = (u0 + u1) / 2, r = (u1 - u0) / 2, crown = Math.min(D(mid) - 2.3, SPRING + r * 0.86), rise = crown - SPRING, ring = r > 9 ? 1.35 : 1.05, N = 28;
      // A flattened arch with three curves, as French bridge builders drew it.
      const bow = (q, e = 0) => { const t = abs(q) / (r + e); return t >= 1 ? SPRING : SPRING + (rise + e) * (1 - t ** 2.25) ** (1 / 2.25); }, cut = Array.from({ length: N + 1 }, (_, j) => mid - r * cos((j / N) * PI));
      for (let j = 0; j < N; j++) {
        const [a, b] = [cut[j], cut[j + 1]], [x, y] = [a - mid, b - mid];
        for (const e of [-1, 1]) { face(BRICK, e, a, b, bow(x, ring), bow(y, ring), top(a), top(b)); face(STONE, e, a, b, bow(x), bow(y), bow(x, ring), bow(y, ring), w + 0.14); }
        under(j % 5 === 2 ? STONE : BRICK, a, b, bow(x), bow(y));
      }
    }
    for (const [i, [u, half]] of PIERS.entries()) {
      const R = half > 5 ? 2.15 : 1.65, c = D(u) - (half > 5 ? 5.2 : 4.3), ring = half > 5 ? 1.35 : 1.05, n = 14;
      // The wall over the pier, with the opening that lets floods through.
      const cut = [u - half, ...Array.from({ length: n + 1 }, (_, j) => u - R * cos((j / n) * PI)), u + half], open = (v) => sqrt(max(0, R * R - (v - u) ** 2));
      for (let j = 0; j + 1 < cut.length; j++) {
        const [a, b] = [cut[j], cut[j + 1]], inside = j > 0 && j < cut.length - 2;
        for (const e of [-1, 1]) { if (inside) { face(BRICK, e, a, b, SPRING, SPRING, c - open(a), c - open(b)); face(BRICK, e, a, b, c + open(a), c + open(b), top(a), top(b)); } else face(BRICK, e, a, b, SPRING, SPRING, top(a), top(b)); }
        if (inside) { under(WORN, a, b, c + open(a), c + open(b)); s.quad(WORN, p(a, w, c - open(a)), p(a, -w, c - open(a)), p(b, -w, c - open(b)), p(b, w, c - open(b))); }
      }
      for (const f of sides(box(-long / 2, long / 2, -w, w)).filter((_, j) => j % 2 === 0)) {
        const t = f.at(1, 0)[0] > f.at(0, 0)[0] ? 1 : -1, x = t * (u - long / 2), y = B.Y(c);
        // A stone frame shaped like a shield around the opening, with a keystone above.
        k.hoop(STONE, f, [x, y], [[R + 1.05, 0], [R + 1.05, 0.28], [R + 0.45, 0.42], [R + 0.05, 0.42], [R, 0]], 26);
        k.slab(STONE, f, [[x - R - 1.05, y - R - 0.5], [x - R + 0.5, y - R - 1.4], [x + R - 0.5, y - R - 1.4], [x + R + 1.05, y - R - 0.5], [x + R * 0.8, y - R + 0.05], [x - R * 0.8, y - R + 0.05]], 0, 0.3);
        k.slab(STONE, f, [[x - 0.45, y + R + 0.35], [x + 0.45, y + R + 0.35], [x + 0.7, y + R + 1.65], [x - 0.7, y + R + 1.65]], 0, 0.5);
      }
      // Pointed noses against the current, topped with stone steps up to the opening.
      const reach = 9.2, cap = c - R - 1.5, body = Math.min(136.6, cap - 1.4), tip = (q, z, out, e) => [p(u - q, e * (w - 0.6), z), p(u - q, e * (w + out * 0.22), z), p(u - q * 0.45, e * (w + out * 0.8), z), p(u, e * (w + out), z), p(u + q * 0.45, e * (w + out * 0.8), z), p(u + q, e * (w + out * 0.22), z), p(u + q, e * (w - 0.6), z)];
      for (const e of [-1, 1]) {
        const nose = [[half + 0.35, 129, reach], [half + 0.35, WATER + 0.9, reach], [half, WATER + 1, reach - 0.5], [half, body, reach - 0.5]], steps = 5;
        for (let j = 0; j < steps; j++) { const z = body + ((cap - body) * (j + 1)) / steps, q = 1 - (j + 1) / (steps + 1); nose.push([half * (0.35 + 0.65 * q), z - (cap - body) / steps + 0.02, (reach - 0.5) * q], [half * (0.35 + 0.65 * q), z, (reach - 0.5) * q]); }
        s.skin(WORN, nose.map(([q, z, out]) => { const v = tip(q, z, out, e); return e < 0 ? v : v.reverse(); }));
      }
      s.box(WORN, u - long / 2, 0, half * 2, w * 2 - 0.02, B.Y(129), B.Y(SPRING));
    }
    // The ends, against the quays.
    for (const [a, b] of [[-1, edges[0]], [edges.at(-1), long + 1]]) { for (const e of [-1, 1]) face(BRICK, e, a, b, 130, 130, top(a), top(b)); const u = a < 0 ? b : a, v = [p(u, -w, 130), p(u, w, 130), p(u, w, top(u)), p(u, -w, top(u))]; s.quad(STONE, ...(a < 0 ? v : v.reverse())); }
    // The road, a stone band, the parapet and its coping.
    for (let i = 0, n = 64; i < n; i++) {
      const [a, b] = [(long * i) / n, (long * (i + 1)) / n], [y, z] = [D(a), D(b)]; s.quad(ROAD, p(a, -w, y - 0.12), p(b, -w, z - 0.12), p(b, w, z - 0.12), p(a, w, y - 0.12));
      for (const e of [-1, 1]) { s.bar(STONE, p(a, e * (w + 0.12), y - 0.35), p(b, e * (w + 0.12), z - 0.35), 0.75, 0.6); s.bar(PALE, p(a, e * (w - 0.1), y + 0.45), p(b, e * (w - 0.1), z + 0.45), 0.42, 1); s.bar(STONE, p(a, e * (w - 0.1), y + 1.02), p(b, e * (w - 0.1), z + 1.02), 0.62, 0.16); }
    }
    // Lamps over the piers and the middle of the arches.
    const mids = [0, 1, 2, 3, 4, 5, 6].map((i) => (edges[2 * i] + edges[2 * i + 1]) / 2);
    for (const u of [...PIERS.map((q) => q[0]), ...mids]) for (const e of [-1, 1]) { const y = B.Y(D(u)), x = u - long / 2, n = e * (w - 0.9); k.turned(IRON, x, n, [[0.24, y], [0.2, y + 0.7], [0.09, y + 1], [0.07, y + 6.2], [0.02, y + 6.8]], 8); for (const t of [-1, 1]) { s.bar(IRON, [x, y + 5.6, -n], [x + t * 0.8, y + 5.9, -n], 0.07); k.turned("lamp #ffe2a6", x + t * 0.8, n, [[0.12, y + 5.2], [0.22, y + 5.75]], 6); k.turned(IRON, x + t * 0.8, n, [[0.26, y + 5.75], [0.04, y + 6.05]], 6); } }
    k.turn(B.turn);
    return save(k, "pont-neuf", "Pont Neuf", "w420826560", B.at, "The road's height and line are measured from IGN's laser scan, and the six piers stand where OpenStreetMap's outline has them. The road past both ends eases down to the map's ground. The curve of the seven arches, the round openings, stone frames, noses, parapet, lamps and colors are estimated from openly licensed photos on Wikimedia Commons, such as Pont-Neuf de Toulouse 6.jpg.", { road: B.road(20) });
  },
  /** A road on plain curved beams between four brick piers. It was rebuilt in the 1980s, so its ironwork stays simple. */
  async pierre() {
    const deck = [[-4, 142.3], [12, 142.9], [28, 143.4], [44, 143.8], [60, 144.2], [76, 144.5], [92, 144.6], [116, 144.8], [140, 144.7], [156, 144.5], [172, 144.3], [188, 143.9], [204, 143.5], [220, 143.05], [236, 142.72], [244, 142.5], [250, 142.25]];
    const B = river([43.601265, 1.434133], [43.603248, 1.435564], deck, 19.5), { long, D, p } = B, k = masonry(), { s } = k, w = 6.4, WHITE = "metal #d5dad6", GREEN = "metal #6f9a8c", PIERS = [34.7, 89.6, 144.6, 199.6], ends = [0, ...PIERS, long];
    for (let i = 0; i + 1 < ends.length; i++) {
      const a = ends[i] + (i ? 1.9 : 0), b = ends[i + 1] - (i + 2 < ends.length ? 1.9 : 0), n = 16, foot = i === 0 || i + 2 === ends.length ? 3 : 3.6, low = (u) => { const t = (u - a) / (b - a); return D(u) - 1.15 - foot * (2 * t - 1) ** 2; };
      for (let j = 0; j < n; j++) { const u = a + ((b - a) * j) / n, v = a + ((b - a) * (j + 1)) / n; for (const d of [-w + 0.4, w - 0.4]) { s.bar(WHITE, p(u, d, low(u)), p(v, d, low(v)), 0.4, 0.5); s.bar(WHITE, p(u, d, D(u) - 0.75), p(v, d, D(v) - 0.75), 0.4, 0.4); if (D(u) - low(u) > 1.6) s.bar(WHITE, p(u, d, low(u)), p(u, d, D(u) - 0.7), 0.2); if (j % 2 && D(v) - low(v) > 1.6) s.bar(WHITE, p(v, d, low(v)), p(u, d, D(u) - 0.75), 0.16); } if (j % 4 === 0) s.bar(WHITE, p(u, -w + 0.4, D(u) - 0.9), p(u, w - 0.4, D(u) - 0.9), 0.3, 0.5); }
    }
    for (const u of PIERS) {
      const plan = (q, out) => { const t = u - long / 2; return [[t - q, -w - out * 0.25], [t, -w - out], [t + q, -w - out * 0.25], [t + q, w + out * 0.25], [t, w + out], [t - q, w + out * 0.25]]; }, Y = B.Y;
      s.skin(STONE, [[2.3, 4.6, 129], [2.3, 4.6, 134], [2.05, 4.3, 134.1]].map(([q, o, z]) => lift(plan(q, o), Y(z)))); s.skin(BRICK, [[1.9, 4.1, 134.1], [1.9, 4.1, 137.2]].map(([q, o, z]) => lift(plan(q, o), Y(z)))); s.skin(STONE, [[2.1, 4.3, 137.2], [2.1, 4.3, 137.6], [1.6, 0.4, 138.2]].map(([q, o, z]) => lift(plan(q, o), Y(z))));
      for (const e of [-1, 1]) { s.box(BRICK, u - long / 2, -e * (w + 0.35), 3.2, 2.3, Y(137.6), Y(D(u) + 0.9)); s.box(PALE, u - long / 2, -e * (w + 0.35), 3.6, 2.7, Y(D(u) + 0.9), Y(D(u) + 1.25)); }
      s.box(BRICK, u - long / 2, 0, 2.6, w * 2 - 1.6, Y(137.6), Y(D(u) - 1.2));
    }
    for (let i = 0, n = 48; i < n; i++) {
      const [a, b] = [(long * i) / n, (long * (i + 1)) / n], [y, z] = [D(a), D(b)]; s.quad(ROAD, p(a, -w, y - 0.1), p(b, -w, z - 0.1), p(b, w, z - 0.1), p(a, w, y - 0.1)); s.quad(ROAD, p(a, w, y - 0.55), p(b, w, z - 0.55), p(b, -w, z - 0.55), p(a, -w, y - 0.55));
      for (const e of [-1, 1]) { s.bar(GREEN, p(a, e * w, y - 0.3), p(b, e * w, z - 0.3), 0.3, 0.55); for (const o of [0.2, 1.1]) s.bar(GREEN, p(a, e * (w - 0.1), y + o), p(b, e * (w - 0.1), z + o), 0.09); for (let j = 0; j < 8; j++) { const u = a + ((b - a) * j) / 8; s.bar(GREEN, p(u, e * (w - 0.1), D(u) + 0.1), p(u, e * (w - 0.1), D(u) + 1.1), 0.05); } }
    }
    for (let u = 8; u < long; u += 27.45) for (const e of [-1, 1]) { const y = B.Y(D(u)), x = u - long / 2, n = e * (w - 0.4); k.turned(GREEN, x, n, [[0.2, y], [0.1, y + 0.9], [0.07, y + 5.2]], 8); k.turned("lamp #ffe2a6", x, n, [[0.16, y + 5.2], [0.28, y + 5.8]], 6); k.turned(GREEN, x, n, [[0.32, y + 5.8], [0.04, y + 6.2]], 6); }
    k.turn(B.turn);
    return save(k, "pont-saint-pierre", "Pont Saint-Pierre", "w1007478960", B.at, "The road's height, line and width are measured from IGN's laser scan, and the four piers stand where OpenStreetMap's outline has them. The bridge was rebuilt in the 1980s, so its beams, railing and lamps are simple stand-ins, not copies. Their size and the colors are estimated from openly licensed photos on Wikimedia Commons, such as Toulouse - Pont Saint-Pierre 05.jpg.", { road: B.road(12.4) });
  },
  /** Five wide arches of stone and brick. Each is really two narrow bridges side by side, with a roadway laid across both. */
  async catalans() {
    // Heights of the roadway from Saint-Cyprien to the Amidonniers, measured in the scan every ten meters.
    const deck = [[-10, 140.7], [0, 140.8], [20, 141.2], [40, 141.6], [60, 142], [80, 142.4], [100, 142.75], [120, 143], [130, 143.05], [140, 143], [160, 142.75], [180, 142.4], [200, 142], [220, 141.6], [240, 141.2], [250, 141], [264, 140.7]];
    const B = river([43.602050, 1.427890], [43.604420, 1.428050], deck, 15.5), { long, D, p } = B, k = masonry(), { s } = k, RED = "brick #a5735b", PALE2 = "ashlar #d9ceb4", GREEN = "metal #6f9a80", WALK = "stone #a98f82", WATER = 126.4, SPRING = 131.2, w = 11, RIBS = [[6, 9.4], [-9.4, -6]];
    const SPANS = [38.5, 42, 46, 42, 38.5], PIER = 6.6, arches = []; { let u = 13.4; for (const l of SPANS) { arches.push([u, u + l]); u += l + PIER; } }
    const RING = 1.25, bow = ([a, b], u, e = 0) => { const m = (a + b) / 2, r = (b - a) / 2, t = abs(u - m) / (r + e), rise = D(m) - 1.9 - SPRING; return t >= 1 ? SPRING : SPRING + (rise + e * 0.85) * (1 - t ** 2.1) ** (1 / 2.1); }, top = (u) => D(u) - 0.75;
    const face = (m, e, d, a, b, lo0, lo1, hi0, hi1) => { if (hi0 - lo0 < 0.01 && hi1 - lo1 < 0.01) return; const v = [p(a, d, lo0), p(b, d, lo1), p(b, d, max(hi1, lo1)), p(a, d, max(hi0, lo0))]; s.quad(m, ...(e < 0 ? v : [v[1], v[0], v[3], v[2]])); };
    for (const [d0, d1] of RIBS) {
      const walls = [[-1, d0], [1, d1]], under = (m, a, b, z0, z1) => s.quad(m, p(a, d0, z0), p(a, d1, z0), p(b, d1, z1), p(b, d0, z1));
      for (const A of arches) {
        const N = 30, m = (A[0] + A[1]) / 2, r = (A[1] - A[0]) / 2, cut = Array.from({ length: N + 1 }, (_, j) => m - r * cos((j / N) * PI));
        for (let j = 0; j < N; j++) { const [a, b] = [cut[j], cut[j + 1]]; for (const [e, d] of walls) face(PALE2, e, d + e * 0.12, a, b, bow(A, a), bow(A, b), bow(A, a, RING), bow(A, b, RING)); under(PALE2, a, b, bow(A, a), bow(A, b)); }
      }
      // The brick above the arches, with a tall round-topped opening over every pier.
      const piers = arches.slice(0, -1).map((A, i) => (A[1] + arches[i + 1][0]) / 2), Rv = 3.5, marks = new Set([0.6, long - 0.6]); for (const [a, b] of arches) for (let j = 0; j <= 26; j++) marks.add(a + ((b - a) * j) / 26); for (const u of piers) for (let j = 0; j <= 14; j++) marks.add(u - Rv * cos((j / 14) * PI)); const cut = [...marks].sort((a, b) => a - b), belly = (u) => { let y = SPRING; for (const A of arches) y = max(y, bow(A, u, RING)); return y; };
      for (let j = 0; j + 1 < cut.length; j++) { const [a, b] = [cut[j], cut[j + 1]]; if (b - a < 0.005) continue; const m = (a + b) / 2, u = piers.find((q) => abs(m - q) < Rv), end = m < arches[0][0] || m > arches.at(-1)[1], base = (v) => (end ? WATER - 1 : belly(v));
        if (u === undefined) { for (const [e, d] of walls) face(end ? PALE2 : RED, e, d, a, b, base(a), base(b), top(a), top(b)); continue; }
        const c = top(u) - 1 - Rv, open = (v) => c + sqrt(max(0, Rv * Rv - (v - u) ** 2)), sill = (v) => max(belly(v), SPRING + 1.9 + abs(v - u) * 0.75), dip = (v) => Math.min(sill(v), open(v)); for (const [e, d] of walls) { face(PALE2, e, d, a, b, SPRING, SPRING, dip(a), dip(b)); face(RED, e, d, a, b, open(a), open(b), top(a), top(b)); } under("brick #b98a70", a, b, open(a), open(b)); s.quad(PALE2, p(b, d0, dip(b)), p(b, d1, dip(b)), p(a, d1, dip(a)), p(a, d0, dip(a))); }
      for (const [e, d] of walls) for (const u of piers) { const c = top(u) - 1 - Rv; for (let j = 0; j < 14; j++) { const q = (t, r) => [u + r * cos(t), c + r * sin(t)], a = q((j * PI) / 14, Rv), b = q(((j + 1) * PI) / 14, Rv), g = q(((j + 1) * PI) / 14, Rv + 0.5), h = q((j * PI) / 14, Rv + 0.5), v = [a, h, g, b].map(([x, z]) => p(x, d + e * 0.1, z)); s.quad(PALE2, ...(e < 0 ? v : v.reverse())); } }
      // The piers: a wide foot in the water and rough courses of stone, rounded at both ends.
      const mid = (d0 + d1) / 2, half = (d1 - d0) / 2, plan = (q, o) => Array.from({ length: 16 }, (_, i) => { const a = ((i + 0.5) * PI) / 8, x = cos(a), y = sin(a), n = 3.2, g = (abs(x) ** n + abs(y) ** n) ** (-1 / n); return [x * g * q, -(mid + y * g * (half + o))]; });
      for (const u of piers) { const y = B.Y, steps = [[PIER / 2 + 1.5, 1.4, WATER - 2], [PIER / 2 + 1.5, 1.4, WATER + 0.5], [PIER / 2 + 0.75, 0.8, WATER + 0.7]]; for (let j = 0; j < 5; j++) { const z = WATER + 0.7 + ((SPRING - WATER - 0.7) * j) / 5, z2 = WATER + 0.7 + ((SPRING - WATER - 0.7) * (j + 1)) / 5, q = 0.7 - j * 0.13; steps.push([PIER / 2 + q, q, z], [PIER / 2 + q - 0.05, q - 0.05, z2 - 0.08], [PIER / 2 + q - 0.12, q - 0.12, z2 - 0.08]); } s.skin(PALE2, steps.map(([q, o, z]) => plan(q, o).map(([x, n]) => [u - long / 2 + x, y(z), n]).reverse())); s.skin(PALE2, [[PIER / 2, SPRING], [PIER / 2 - 0.02, SPRING + 0.05]].map(([q, z]) => plan(q, 0).map(([x, n]) => [u - long / 2 + x, y(z), n]).reverse())); }
      for (const [u, e] of [[arches[0][0], 1], [arches.at(-1)[1], -1]]) { const v = [p(u, d0, WATER - 1), p(u, d1, WATER - 1), p(u, d1, SPRING), p(u, d0, SPRING)]; s.quad(PALE2, ...(e > 0 ? v.reverse() : v)); }
    }
    // The slab across both, on small brackets, with its walks, roadway and green railing.
    for (let i = 0, n = 66; i < n; i++) {
      const [a, b] = [(long * i) / n, (long * (i + 1)) / n], [y, z] = [D(a), D(b)]; s.quad(ROAD, p(a, -7, y - 0.1), p(b, -7, z - 0.1), p(b, 7, z - 0.1), p(a, 7, y - 0.1)); for (const e of [-1, 1]) { const v = [p(a, e * 7, y + 0.04), p(b, e * 7, z + 0.04), p(b, e * w, z + 0.04), p(a, e * w, y + 0.04)]; s.quad(WALK, ...(e > 0 ? v : v.reverse())); s.bar("stone #d8d6cb", p(a, e * w, y - 0.25), p(b, e * w, z - 0.25), 0.3, 0.6); } s.quad("stone #a8a195", p(a, w, y - 0.55), p(b, w, z - 0.55), p(b, -w, z - 0.55), p(a, -w, y - 0.55));
      for (const e of [-1, 1]) { s.bar("stone #b9b3a6", p((a + b) / 2, e * 9.3, D((a + b) / 2) - 0.95), p((a + b) / 2, e * w, D((a + b) / 2) - 0.6), 0.28, 0.35); for (const o of [0.12, 0.85, 1.1]) s.bar(GREEN, p(a, e * (w - 0.08), y + o), p(b, e * (w - 0.08), z + o), o > 1 ? 0.12 : 0.06); for (let j = 0; j < 5; j++) { const u = a + ((b - a) * j) / 5; s.bar(GREEN, p(u, e * (w - 0.08), D(u) + 0.05), p(u, e * (w - 0.08), D(u) + 1.1), j ? 0.05 : 0.12); } }
      if (i % 2 === 0) s.bar("stone #a8a195", p(a, -9, y - 0.8), p(a, 9, y - 0.8), 0.35, 0.5);
    }
    // Tall lamps with three lanterns, over the piers and the middle of the arches.
    for (const u of [...arches.map((A) => (A[0] + A[1]) / 2), ...arches.slice(0, -1).map((A) => A[1] + PIER / 2), 5, long - 5]) for (const e of [-1, 1]) { const y = B.Y(D(u)), x = u - long / 2, n = e * (w - 0.7); k.turned("metal #3f5a4c", x, n, [[0.3, y], [0.26, y + 0.9], [0.12, y + 1.2], [0.08, y + 7.4], [0.03, y + 7.9]], 8); for (const [t, h] of [[-0.8, 6.9], [0.8, 6.9], [0, 7.7]]) { if (t) s.bar("metal #3f5a4c", [x, y + 6.4, -n], [x + t, y + 6.8, -n], 0.07); k.turned("lamp #ffe2a6", x + t, n, [[0.13, y + h], [0.24, y + h + 0.5]], 6); k.turned("metal #3f5a4c", x + t, n, [[0.28, y + h + 0.5], [0.04, y + h + 0.8]], 6); } }
    k.turn(B.turn);
    return save(k, "pont-des-catalans", "Pont des Catalans", "w108979310", B.at, "The roadway's height, line and width are measured from IGN's laser scan. The spans of the five arches and the width of the piers are an estimate: together they fill the length that OpenStreetMap gives the bridge. The curve of the arches, the openings over the piers, the railing, the lamps and the colors are estimated from openly licensed photos on Wikimedia Commons, such as Pont des Catalans vu depuis le jardin Raymond VI 01.JPG.", { road: B.road(21) });
  },
  /** A square brick keep with corner turrets, a steep slate roof and a slim bell tower. */
  async donjon() {
    const at = [43.604407, 1.444778], k = masonry(), { s } = k, plan = [[43.6043295, 1.4446935], [43.604371, 1.4448895], [43.6044841, 1.4448606], [43.6044443, 1.4446702]].map(from(at)), face = sides(plan), LEAD = "lead #6d767c";
    s.skin(BRICK, [[0.35, -3], [0.3, 1.2], [0, 1.6], [0, 15.4]].map(([e, y]) => lift(grow(plan, e), y))); s.skin(STONE, [[0.42, -3], [0.38, 0.5], [0.1, 0.7]].map(([e, y]) => lift(grow(plan, e), y)), { cap: false });
    // A crossed stone window, two on the long sides and one on the short ones.
    const window = (f, u, y, w = 1.7, h = 2.3) => { k.block(STONE, f, u - w / 2 - 0.35, u + w / 2 + 0.35, y - 0.3, y + h + 0.35, 0, 0.12); k.pane(GLASS, f, u - w / 2, u + w / 2, y, y + h, 0.14); k.block(STONE, f, u - 0.11, u + 0.11, y, y + h, 0.1, 0.24); k.block(STONE, f, u - w / 2, u + w / 2, y + h * 0.58, y + h * 0.58 + 0.2, 0.1, 0.24); k.block(STONE, f, u - w / 2 - 0.5, u + w / 2 + 0.5, y + h + 0.35, y + h + 0.6, 0, 0.3); };
    for (const f of face) {
      const h = f.long / 2, long = f.long > 14.5; for (const y of [4.4, 9.6]) for (const u of long ? [-3.4, 3.2] : [0.6]) window(f, u, y); if (long) window(f, 0, 0.9, 1.1, 1.6);
      // Stone brackets carry a brick walk with narrow gaps.
      k.row(STONE, f, -h + 1.2, h - 1.2, 0.95, 0.42, 13.9, 15.4, 0, 0.75); k.row(STONE, f, -h + 1.2, h - 1.2, 0.95, 0.42, 13.2, 13.9, 0, 0.4); k.block(STONE, f, -h, h, 15.4, 15.75, -0.4, 0.8);
      const n = 6, step = (f.long - 2.4) / n; k.block(BRICK, f, -h, h, 15.75, 16.9, 0.3, 0.75); for (let i = 0; i < n; i++) { const a = -h + 1.2 + step * i; k.block(BRICK, f, a + 0.3, a + step - 0.3, 16.9, 18.1, 0.3, 0.75); k.block(STONE, f, a + 0.2, a + step - 0.2, 18.1, 18.35, 0.2, 0.85); }
    }
    k.lid(LEAD, grow(plan, 0.4), 15.8);
    // Round turrets on the corners.
    for (const [x, n] of plan) { const f = 1 - 0.25 / hypot(x, n), a = x * f, b = n * f; k.turned(STONE, a, b, [[0.25, 10.6], [0.8, 11.8], [1.2, 12.6], [1.3, 13.2]], 16); k.turned(BRICK, a, b, [[1.3, 13.2], [1.3, 18.1]], 16); k.turned(STONE, a, b, [[1.38, 15.3], [1.5, 15.5], [1.38, 15.75]], 16); k.turned(STONE, a, b, [[1.3, 18], [1.55, 18.25], [1.55, 18.5]], 16); k.turned(SLATE, a, b, [[1.62, 18.5], [1.05, 20.3], [0.5, 22], [0.05, 23.4]], 16); k.turned(LEAD, a, b, [[0.09, 23.3], [0.03, 24.4]], 6); }
    // The roof, hipped on all sides.
    const eave = lift(grow(plan, -0.7), 16.2), t = (14.8 * PI) / 180, ridge = [[-3, -0.8], [3.2, 0.9]].map(([x, n]) => [x, 27.4, -n]), [a, b, c, d] = eave, [r0, r1] = ridge;
    s.quad(SLATE, a, b, r1, r0); s.tri(SLATE, b, c, r1); s.quad(SLATE, c, d, r0, r1); s.tri(SLATE, d, a, r0); s.bar(LEAD, r0, r1, 0.3); for (const [p, r] of [[a, r0], [d, r0], [b, r1], [c, r1]]) s.bar(LEAD, p, r, 0.16);
    // The clock in its small gable, on the side toward the garden.
    { const f = face[1], u = 0; k.slab(STONE, f, [[u - 1.6, 16], [u + 1.6, 16], [u + 1.6, 20.6], [u, 23.4], [u - 1.6, 20.6]], -3.4, -0.7); k.hoop(PALE, f, [u, 19.6], [[1.12, -0.7], [1.12, -0.55], [0.95, -0.55]], 24); k.hoop("stone #f1eee4", f, [u, 19.6], [[0.95, -0.56], [0.01, -0.56]], 24); k.pane(IRON, f, u - 0.05, u + 0.05, 19.6, 20.35, -0.5); k.pane(IRON, f, u, u + 0.5, 19.55, 19.65, -0.5); for (const e of [-1, 1]) k.slab(SLATE, f, e > 0 ? [[u, 23.45], [u + 1.9, 20.2], [u + 1.9, 20.5], [u, 23.8]] : [[u, 23.8], [u - 1.9, 20.5], [u - 1.9, 20.2], [u, 23.45]], -5, -0.55); for (const e of [-1, 1]) k.block(STONE, f, u + e * 1.75 - 0.2, u + e * 1.75 + 0.2, 16, 21.4, -1.2, -0.6); }
    { const [x, n] = [-5.6, 1.6]; k.square(BRICK, x, n, [[0.6, 18], [0.6, 25]], 14.8); k.square(STONE, x, n, [[0.72, 25], [0.72, 25.4]], 14.8); }
    // The bell tower: a slate foot, an open storey with small arches, and a thin spire with four pinnacles.
    { const [x, n] = [2.9, 1.2]; k.square(SLATE, x, n, [[1.9, 24.6], [1.45, 27], [1.45, 27.5]], 14.8); k.square(LEAD, x, n, [[1.7, 27.5], [1.7, 27.8]], 14.8); for (let i = 0; i < 4; i++) { const g = t + PI / 4 + (i * PI) / 2, X = x + 1.75 * cos(g), N = n + 1.75 * sin(g); k.square(LEAD, X, N, [[0.17, 27.8], [0.17, 30.8]], 14.8); k.square(LEAD, X, N, [[0.26, 30.8], [0.02, 32.6]], 14.8); const o = g + PI / 2, X2 = x + 1.75 * cos(o), N2 = n + 1.75 * sin(o); s.bar(LEAD, [X, 28.6, -N], [X2, 28.6, -N2], 0.09); s.bar(LEAD, [X, 30.4, -N], [X2, 30.4, -N2], 0.2, 0.5); s.bar(LEAD, [(X + X2) / 2, 27.8, -(N + N2) / 2], [(X + X2) / 2, 30.4, -(N + N2) / 2], 0.1); } k.square(LEAD, x, n, [[1.55, 30.6], [1.55, 30.9], [0.8, 31.6], [0.62, 32], [0.55, 33]], 14.8); k.square(SLATE, x, n, [[0.75, 33], [0.3, 34.6], [0.04, 36.4]], 14.8); }
    return save(k, "donjon-du-capitole", "Donjon du Capitole", "w34923008", at, "The outline is from OpenStreetMap. Walls and the steep roof follow IGN's laser scan, which sees the bell tower up to 32 m and misses its thin spire, so the last meters are estimated. Windows, brackets, turrets, clock, bell tower and colors are estimated from openly licensed photos on Wikimedia Commons, such as Capitole Toulouse - Le donjon.jpg.");
  },
  /** Saint-Étienne: a low, wide nave beside a tall Gothic choir that doesn't line up with it. x runs along the church, from the west front. */
  async etienne() {
    const at = [43.59989, 1.4504453], k = masonry(), { s } = k, P = (x, y, z) => [x, z, -y], LOW = -1.5;
    // The old nave: one wide roof that falls from the bell tower to the south.
    const west = [-56.6, -20, -20, 2.7], [wS, , wN, wW] = sides(box(...west));
    { const mid = (west[2] + west[3]) / 2, U = (y) => mid - y, H = (y) => 18.3 + ((y + 20) / 22.7) * 6.2, d = 0;
      // West front, in meters south of the tower: a pale stone panel with the rose, and a big portal off its middle.
      const pale = [-17, 0.4], hole = [light(k, wW, U(-10.3), 0, 9.4, 4.6, { rise: 3.6, deep: 1.5, frame: PALE, glass: PALE })];
      k.wall(BRICK, wW, U(2.7), U(0.4), LOW, 18.3, d); k.wall(PALE, wW, U(0.4), U(-17), LOW, 18.3, d, hole); k.wall(BRICK, wW, U(-17), U(-20), LOW, 18.3, d);
      k.slab(BRICK, wW, [[U(-20), 18.3], [U(-20), 18.31], [U(2.7), 24.5], [U(2.7), 18.3]].reverse(), -0.5, 0);
      // The two doors and the carved stone above them.
      for (const e of [-1, 1]) k.block(DOOR, wW, U(-10.3) + e * 1.1 - 0.95, U(-10.3) + e * 1.1 + 0.95, 0, 4.3, -1.5, -1.3); k.block(STONE, wW, U(-10.3) - 0.15, U(-10.3) + 0.15, 0, 4.4, -1.5, -1.1); k.block(STONE, wW, U(-10.3) - 2.3, U(-10.3) + 2.3, 4.3, 4.65, -1.5, -1.2);
      frame(k, STONE, wW, U(-10.3), 0, 9.4, 4.6, 3.6, 0.5, 0.45); frame(k, PALE, wW, U(-10.3), 0, 10, 5.6, 4, 0.5, 0.7); frame(k, STONE, wW, U(-10.3), 0, 10.6, 6.6, 4.4, 0.35, 0.5);
      // A pointed stone gable over the portal, with a slim pinnacle on each side.
      for (const e of [-1, 1]) { s.bar(PALE, wW.at(U(-10.3) + e * 3.4, 9, 0.5), wW.at(U(-10.3) + e * 0.9, 12.4, 0.5), 0.45, 0.45); s.bar(PALE, wW.at(U(-10.3) + e * 0.9, 12.4, 0.5), wW.at(U(-10.3), 16, 0.5), 0.35, 0.35); k.block(PALE, wW, U(-10.3) + e * 4.4 - 0.4, U(-10.3) + e * 4.4 + 0.4, LOW, 11.6, 0, 0.9); const q = wW.at(U(-10.3) + e * 4.4, 0, 0.45); k.square(PALE, q[0], -q[2], [[0.32, 11.6], [0.32, 13], [0.04, 16.4]]); }
      // The rose window under a wide blind arch.
      const r = [U(-7.2), 15.6]; k.hoop(GLASS, wW, r, [[2.75, 0.05], [0.01, 0.05]], 32); k.hoop(STONE, wW, r, [[3.6, 0], [3.6, 0.45], [3.2, 0.35], [2.75, 0.06]], 32); for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; s.bar(STONE, wW.at(r[0] + 0.6 * cos(a), r[1] + 0.6 * sin(a), 0.12), wW.at(r[0] + 2.8 * cos(a), r[1] + 2.8 * sin(a), 0.12), 0.13); } k.hoop(STONE, wW, r, [[1.85, 0.05], [1.85, 0.2], [1.65, 0.2], [1.65, 0.05]], 24); k.hoop(STONE, wW, r, [[0.7, 0.05], [0.7, 0.22], [0.45, 0.22]], 12);
      frame(k, STONE, wW, U(-8.4), 13.3, 21.2, 14.6, 7.3, 1, 0.55);
      for (const y of [-2.6, -12.9]) { k.block(GLASS, wW, U(y) - 0.4, U(y) + 0.4, 13.8, 15.6, 0, 0.06); frame(k, STONE, wW, U(y), 13.7, 15.9, 0.9, 0.45, 0.35, 0.25); }
      k.block(PALE, wW, U(0), U(-15.6), 11.9, 12.2, 0, 0.7); k.row(PALE, wW, U(0), U(-15.6), 0.62, 0.3, 12.2, 13, 0.45, 0.65); k.block(PALE, wW, U(0), U(-15.6), 13, 13.2, 0.35, 0.7);
      frame(k, STONE, wW, U(-2.6), 0, 10.8, 4, 2, 0.45, 0.35); k.block(BRICK, wW, U(-15.8), U(-19.4), LOW, 18.6, 0, 1.5); s.quad(TILE, wW.at(U(-15.6), 18.5, 1.7), wW.at(U(-19.6), 18.5, 1.7), wW.at(U(-19.6), 19.4, -0.1), wW.at(U(-15.6), 19.4, -0.1));
    }
    { const holes = [-14, -4, 6, 14].map((u) => light(k, wS, u, 12.6, 16.6, 1.7, { bars: 1 })); k.wall(BRICK, wS, -18.3, 18.3, LOW, 18.3, 0, holes); k.wall(BRICK, wN, -18.3, 18.3, LOW, 19.5, 0, [-15, -8, 14].map((u) => light(k, wN, u, 11, 16, 1.6, { bars: 1 }))); for (const u of [-18, -9, 1, 10, 17.6]) k.block(BRICK, wS, u - 0.7, u + 0.7, LOW, 16.8, 0, 1.3); }
    // The first bays are higher than the last ones, which have two slopes.
    shed(k, box(-56.9, -34, -20.6, 2.9), [18.1, 18.1, 24.6, 24.6]); s.quad(BRICK, P(-34, -20, 18.2), P(-34, 2.7, 18.2), P(-34, 2.7, 24.5), P(-34, -20, 18.3)); shed(k, box(-34, -16.5, -20.6, -9), [18, 18, 21.3, 21.3]); shed(k, box(-34, -16.5, -9, 3.1), [21.3, 21.3, 19.4, 19.4]);
    // The bell tower: a tall slice of brick, windows near its top, and a bell in an open stone gable.
    { const plan = box(-52.8, -36.6, 0.4, 6.8), f = sides(plan); s.skin(BRICK, [[0.5, LOW], [0.5, 12], [0.25, 12.4], [0.25, 27.4], [0, 27.8]].map(([e, y]) => lift(grow(plan, e), y)), { cap: false }); s.skin(STONE, [[0, 27.8], [0.2, 27.9], [0.2, 28.2], [0, 28.3]].map(([e, y]) => lift(grow(plan, e), y)), { cap: false });
      const two = (g, us, y0, y1, w, o) => us.map((u) => light(k, g, u, y0, y1, w, { glass: "metal #2c2723", ...o }));
      for (const [i, g] of f.entries()) { const h = g.long / 2, us = i % 2 ? [-1, 1] : [-5.6, -3.7, -0.95, 0.95, 3.7, 5.6]; k.wall(BRICK, g, -h, h, 28.3, 41.6, 0, [...two(g, us, 36.6, 40.6, 1.05), ...two(g, i % 2 ? [-0.75, 0.75] : [-4.6, 0, 4.6], 30.6, 34, 1.05)]); for (const e of [-1, 1]) k.block(BRICK, g, e * h - (e > 0 ? 0.9 : 0), e * h + (e > 0 ? 0 : 0.9), 28.3, 38, 0, 0.35); k.mould(STONE, g, -h - 0.3, h + 0.3, [[0, 41.4], [0.35, 41.7], [0.35, 42]]); k.block(BRICK, g, -h, h, 41.6, 42.9, -0.35, 0.1); k.block(STONE, g, -h - 0.1, h + 0.1, 42.9, 43.1, -0.45, 0.2); }
      k.lid(TILE, plan, 41.9); for (const [x, y] of plan) k.square(STONE, x * 0.998, y, [[0.4, 43], [0.4, 44.2], [0.5, 44.3], [0.04, 45.2]]);
      const g = f[3], b = [-0.95, 0.95]; for (const e of b) k.block(STONE, g, e * 1.6 - 0.45, e * 1.6 + 0.45, 42, 47.2, -0.9, 0.05); k.slab(STONE, g, [[-2, 46.9], [2, 46.9], [2, 47.4], [0, 48.7], [-2, 47.4]], -0.95, 0.15); { const q = g.at(0, 0, -0.45); k.turned("metal #4d4a3c", q[0], -q[2], [[0.75, 44.1], [0.6, 44.5], [0.42, 45.4], [0.1, 45.9]], 12); s.bar(IRON, [q[0], 48.6, q[2]], [q[0], 50, q[2]], 0.09); s.bar(IRON, [q[0], 49.5, q[2] - 0.45], [q[0], 49.5, q[2] + 0.45], 0.09); } }
    // The clock turret in front of the tower.
    { const plan = box(-57.4, -52.4, 0.2, 5.4), f = sides(plan), g = f[3]; s.skin(BRICK, [[0, LOW], [0, 24]].map(([e, y]) => lift(plan, y)), { cap: false }); pitched(k, [-57.4, -52.4, 0.2, 5.4], 24, 25.7, "x", 2.8); k.hoop("stone #f1eee4", g, [0, 22.5], [[1.45, 0.12], [0.01, 0.12]], 28); k.hoop(STONE, g, [0, 22.5], [[1.7, 0], [1.7, 0.25], [1.45, 0.25], [1.45, 0.1]], 28); s.bar(IRON, g.at(0, 22.5, 0.18), g.at(0.75, 23.1, 0.18), 0.12, 0.05); s.bar(IRON, g.at(0, 22.5, 0.18), g.at(-0.2, 23.7, 0.18), 0.1, 0.05); for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; s.bar(IRON, g.at(1.15 * cos(a), 22.5 + 1.15 * sin(a), 0.15), g.at(1.35 * cos(a), 22.5 + 1.35 * sin(a), 0.15), 0.08, 0.04); }
      k.block(STONE, g, -2.5, 2.5, 19.6, 19.9, 0, 0.9); k.row(STONE, g, -2.4, 2.4, 0.9, 0.35, 18.8, 19.6, 0, 0.7); k.row(IRON, g, -2.4, 2.4, 0.4, 0.06, 19.9, 20.8, 0.8, 0.86); k.block(IRON, g, -2.4, 2.4, 20.8, 20.88, 0.78, 0.88); for (const y of [8.4, 12.6, 16.6]) k.block(GLASS, g, -0.35, 0.35, y, y + 1.1, 0, 0.05); }
    // Low buildings on both sides of the nave.
    for (const [b, lo, hi, axis, mid] of [[[-50, -41.7, 6.8, 11.3], 8.6, 9.8, "x", 8.6], [[-56.6, -50, 5.4, 11.3], 5.4, 6.6, "y", -53.3], [[-55, -20, -25.4, -20], 11.2, 14.2, "x", -20.4], [[-20, -8, -24, -20], 12, 15, "x", -20.4]]) { s.skin(BRICK, [LOW, lo].map((y) => lift(box(...b), y)), { cap: false }); pitched(k, b, lo, hi, axis, mid); }
    { const g = sides(box(-55, -20, -25.4, -20))[0]; for (let i = 0; i < 7; i++) { const u = -15 + i * 5; k.block(GLASS, g, u - 0.55, u + 0.55, 4.5, 8.4, 0, 0.05); frame(k, STONE, g, u, 4.4, 8.9, 1.1, 0.9, 0.35, 0.18); k.block(BRICK, g, u + 2.1, u + 2.9, LOW, 9.6, 0, 0.9); } }
    // The tall transept that joins the two halves.
    const TOP = 29.4; { const n = box(-16.4, 4, -4, 23.6), so = box(-16.4, -4, -21.4, -4), [nS, nE, nN, nW] = sides(n), [sS, sE, , sW] = sides(so);
      k.wall(BRICK, nN, -10.2, 10.2, LOW, TOP, 0, [light(k, nN, 0, 9, 24, 5.2, { rise: 4.4, bars: 3, deep: 0.8 })]); frame(k, STONE, nN, 0, 9, 24, 5.2, 4.4, 0.5, 0.2);
      k.wall(BRICK, nW, -13.8, 13.8, LOW, TOP, 0, [-8.5, -1.5].map((u) => light(k, nW, u, 17, 26, 2.4, { rise: 2, bars: 1, deep: 0.6 }))); k.wall(BRICK, nE, -13.8, 13.8, LOW, TOP, 0, []); k.wall(BRICK, sW, -8.7, 8.7, 17, TOP, 0, [light(k, sW, 0, 21, 27, 1.8, { bars: 1 })]); k.wall(BRICK, sE, -8.7, 8.7, LOW, TOP, 0, [light(k, sE, -2.5, 19, 27, 2.2, { rise: 1.9, bars: 1 })]);
      k.wall(BRICK, sS, -6.2, 6.2, LOW, TOP, 0, [light(k, sS, 0, 12.5, 25, 4.6, { rise: 3.9, bars: 3, deep: 0.8 }), light(k, sS, 0, 0, 7.4, 3, { rise: 2.4, deep: 1.1, glass: DOOR })]); frame(k, STONE, sS, 0, 12.5, 25, 4.6, 3.9, 0.5, 0.2); frame(k, PALE, sS, 0, 0, 7.4, 3, 2.4, 0.8, 0.5);
      for (const [g, u] of [[nN, -9.2], [nN, 9.2], [sS, -5.4], [sS, 5.4], [nW, -12.8], [nW, -5], [nW, 2]]) { k.block(BRICK, g, u - 0.9, u + 0.9, LOW, 24, 0, 1.8); k.block(BRICK, g, u - 0.75, u + 0.75, 24, 28, 0, 0.9); k.block(STONE, g, u - 1, u + 1, 23.8, 24.1, 0, 1.9); }
      for (const [g, h] of [[nN, 10.2], [nW, 13.8], [nE, 13.8], [sS, 6.2], [sW, 8.7], [sE, 8.7]]) k.mould(STONE, g, -h, h, [[0, TOP - 0.9], [0.4, TOP - 0.6], [0.4, TOP - 0.2]]);
      pitched(k, [-16.4, 4, -4, 23.6], TOP, 34.2, "y", -5.6, { over: 0.6 }); pitched(k, [-16.4, -4, -21.4, -4], TOP, 31.6, "y", -10.2, { over: 0.6 });
      // The north half is higher, so its end wall shows above the south roof and the choir's.
      s.tri(BRICK, P(-16.4, -4, TOP - 0.2), P(4, -4, TOP - 0.2), P(-5.6, -4, 34.1)); k.block(BRICK, nS, -10.2, 10.2, 17, TOP, -0.4, 0);
      // A stair turret on the south corner.
      k.turned(BRICK, -4.4, -20.4, [[1.7, LOW], [1.7, 31]], 8); k.turned(STONE, -4.4, -20.4, [[1.95, 31], [1.95, 31.5], [1.6, 31.6], [0.05, 35]], 8); }
    // The choir's upper walls end in a many-sided apse. Its windows fill the wall between the buttresses.
    const N = [8.6, 16.1, 23.2, 30.4, 37.4], S = [2.6, 9.4, 16.4, 23.4, 30.6, 37.4], cy = 0.75, R = 9.8, X = 39.4, turns = [-90, -54, -18, 18, 54, 90].map((a) => (a * PI) / 180), apse = turns.map((a) => [X + R * cos(a), cy + R * sin(a)]), upper = [[4, cy - R], ...apse, [4, cy + R]], ut = sides(upper);
    const tall = (g, u, w) => light(k, g, u, 18.6, 27.4, w, { rise: w * 0.85, bars: 2, deep: 0.6 });
    ut.forEach((g, i) => { const h = g.long / 2; if (i === ut.length - 1) return; const mids = i === 0 || i === ut.length - 2 ? (i === 0 ? S : N).map((x, j, l) => (x + (l[j + 1] ?? X + 1)) / 2).filter((x) => x < X - 1.5).map((x) => (i === 0 ? x - g.mid[0] : g.mid[0] - x)) : [0], w = i === 0 || i === ut.length - 2 ? 4.1 : 3.4; k.wall(BRICK, g, -h, h, 16.5, TOP, 0, mids.map((u) => tall(g, u, w))); for (const u of mids) frame(k, STONE, g, u, 18.6, 27.4, w, w * 0.85, 0.4, 0.15); k.mould(STONE, g, -h - 0.15, h + 0.15, [[0, TOP - 0.8], [0.45, TOP - 0.45], [0.45, TOP - 0.1]]); });
    { const out = grow(upper, 0.7).map(([x, y], i, l) => (i === 0 || i === l.length - 1 ? [-3.5, y] : [x, y])), a = P(-3.5, cy, 32.6), b = P(X, cy, 32.3), v = out.map(([x, y]) => P(x, y, TOP - 0.1)); s.quad(TILE, v[0], v[1], b, a); for (let i = 1; i < v.length - 2; i++) s.tri(TILE, v[i], v[i + 1], b); s.quad(TILE, v.at(-2), v.at(-1), a, b); }
    // Chapels all around it, one flat terrace with a carved stone rail.
    const ring = [[3.4, -19.2], [42.5, -18.8], [49.5, -14.6], [54, -9.5], [55.9, -2], [54.9, 5.5], [50.6, 13.2], [44, 18.4], [3.9, 18.6]], T = 16.6; k.lid("stone #a99c8a", ring, T);
    const chapel = (g, us, w = 2.1) => { const h = g.long / 2; k.wall(ROSY, g, -h, h, LOW, T, 0, us.map((u) => light(k, g, u, 5, 13.2, w, { rise: w * 0.9, bars: 1, deep: 0.7 }))); for (const u of us) frame(k, STONE, g, u, 5, 13.2, w, w * 0.9, 0.55, 0.12); k.mould(STONE, g, -h - 0.1, h + 0.1, [[0, 2.2], [0.3, 1.9]].reverse()); k.mould(STONE, g, -h - 0.2, h + 0.2, [[0, T - 0.6], [0.45, T - 0.3], [0.45, T]]); k.lid; k.block(PALE, g, -h, h, T, T + 0.2, -0.05, 0.4); k.row(PALE, g, -h, h, 0.75, 0.28, T + 0.2, T + 1, 0.08, 0.28); k.block(PALE, g, -h, h, T + 1, T + 1.2, 0, 0.36); };
    sides(ring).forEach((g, i) => { if (i === 8) return; const list = i === 0 ? S : i === 7 ? N : null; chapel(g, list ? list.map((x, j) => (x + (list[j + 1] ?? 43.6)) / 2).map((x) => (i === 0 ? x - g.mid[0] : g.mid[0] - x)).filter((u) => abs(u) < g.long / 2 - 1.5) : [0]); });
    // Buttresses stand on the chapels' outer wall. Each throws a slim arch across to the choir.
    const prop = (x, y, turn, reach, high) => { const c = cos(turn), e = sin(turn), g = { at: (u, z, d = 0) => [x + c * u + e * d, z, -(y + e * u - c * d)] }, W = 0.75; k.slab(ROSY, g, [[-3.4, 15], [2, LOW], [2, 9.8], [1.2, 11.4], [1.2, T + 2.6], [0.5, high - 2.2], [-0.9, high], [-2.6, high - 1.7], [-3.4, high - 2.6]], -W, W); k.slab(STONE, g, [[0.5, high - 2.3], [0.7, high - 2.1], [-0.9, high + 0.25], [-2.8, high - 1.6], [-2.6, high - 1.9], [-0.9, high - 0.15]], -W - 0.12, W + 0.12); const q = g.at(-0.9, high, 0); k.square(STONE, q[0], -q[2], [[0.3, high], [0.3, high + 0.8], [0.03, high + 2]]);
      const n = 6, lo = (t) => 19 + 5.4 * Math.sin((t * PI) / 2), hi = (t) => high - 2.6 + (27.2 - high + 2.6) * t, f = (t, z) => g.at(-3.4 - (reach - 3.4) * t, z, 0), at2 = (t, z, d) => g.at(-3.4 - (reach - 3.4) * t, z, d); for (let i = 0; i < n; i++) { const [a, b] = [i / n, (i + 1) / n], w = 0.42; for (const d of [-w, w]) { const v = [at2(b, lo(b), d), at2(a, lo(a), d), at2(a, hi(a), d), at2(b, hi(b), d)]; s.quad(ROSY, ...(d > 0 ? v : v.reverse())); } s.quad(STONE, at2(b, hi(b), w), at2(a, hi(a), w), at2(a, hi(a), -w), at2(b, hi(b), -w)); s.quad(STONE, at2(a, lo(a), w), at2(b, lo(b), w), at2(b, lo(b), -w), at2(a, lo(a), -w)); } };
    for (const x of N) prop(x, 18.6, PI / 2, 18.6 - cy - R, x > 35 ? 24.6 : 25); for (const x of S.slice(1)) prop(x, -19, -PI / 2, 19 + cy - R, 24.8); for (const [a, r] of [[-54, 18], [-18, 16.2], [18, 16.2], [54, 17.4]]) { const t = (a * PI) / 180; prop(X + r * cos(t), cy + r * sin(t), t, r - R, 22.8); }
    // The sacristy in the northeast.
    { const b = [40, 55.5, 19, 28.8]; s.skin(BRICK, [LOW, 9].map((y) => lift(box(...b), y)), { cap: false }); pitched(k, b, 9, 10.8, "x", 23.9); }
    k.turn(8.13); return save(k, "cathedrale-saint-etienne", "Cathédrale Saint-Étienne", "w35316357", at, "The outline is from OpenStreetMap. The nave, transept, choir, terrace, tower and every buttress stand where IGN's laser scan has them, at its heights. The scan misses the thin bell gable on the tower, so its last 5 m are estimated. The rose, portal, clock, windows, rail and colors are estimated from openly licensed photos on Wikimedia Commons, and no carving is copied.");
  },
  /** Saint-Sernin: a long Romanesque church with five rows of pillars, a stepped ring of chapels and an eight-sided bell tower over the crossing. */
  async sernin() {
    const at = [43.608382, 1.4418856], k = masonry(), { s } = k, P = (x, y, z) => [x, z, -y], LOW = -1.5, cy = -2.5, BLOCKS = "ashlar #cdb795";
    const round1 = (g, u, y0, y1, w, o = {}) => light(k, g, u, y0, y1, w, { deep: 0.4, frame: BLOCKS, ...o }), brackets = (g, y, h = g.long / 2) => { k.row(BLOCKS, g, -h, h, 0.95, 0.34, y - 0.65, y - 0.2, 0, 0.42); k.block(BLOCKS, g, -h - 0.1, h + 0.1, y - 0.2, y, 0, 0.5); };
    // Bands of pale stone low in the brick walls.
    const bands = (g, h = g.long / 2, ys = [1.2, 2.6, 4]) => { for (const y of ys) k.pane(BLOCKS, g, -h, h, y, y + 0.45, 0.04); };
    // The west block, with its deep buttresses.
    { const b = [-51, -36, -18.8, 15.4], [bS, bE, bN, bW] = sides(box(...b)), c = (b[2] + b[3]) / 2, U = (y) => c - y, h = 17.1;
      const doors = [-1.35, 1.35].map((q) => round1(bW, U(cy) + q * 1.12, 0, 8.2, 2.3, { deep: 1.3, glass: "stone #a08e76" })), sides2 = [6.5, 8.9, -11.5, -13.9].map((y) => round1(bW, U(y), 4.8, 7.8, 0.95)), arcade = [-2, -1, 0, 1, 2].map((q) => round1(bW, U(cy) + q * 1.62, 10.8, 13.4, 1.2, { glass: "metal #57483c", deep: 0.5 }));
      k.wall(BRICK, bW, -h, U(2.6), LOW, 21, 0, sides2); k.wall(BLOCKS, bW, U(2.6), U(-7.6), LOW, 14, 0.35, [...doors, ...arcade]); k.wall(BRICK, bW, U(2.6), U(-7.6), 14, 21, 0.35); k.wall(BRICK, bW, U(-7.6), h, LOW, 21, 0, sides2);
      for (const q of doors) { const u = (q.u0 + q.u1) / 2; for (const e of [-1, 1]) k.block(DOOR, bW, u + e * 0.52 - 0.45, u + e * 0.52 + 0.45, 0, 4.7, -0.95, -0.85); frame(k, BLOCKS, bW, u, 0, 8.2, 2.3, 1.15, 0.35, 0.6); } k.block(BLOCKS, bW, U(2.6), U(-7.6), 9.6, 9.95, 0.35, 0.8); k.row(BLOCKS, bW, U(2.5), U(-7.5), 0.8, 0.3, 9.2, 9.6, 0.35, 0.65);
      const r = [U(cy), 17.9]; k.hoop(GLASS, bW, r, [[2.35, 0.4], [0.01, 0.4]], 32); k.hoop(BLOCKS, bW, r, [[3, 0.35], [3, 0.62], [2.7, 0.62], [2.35, 0.4]], 32); for (let i = -2; i <= 2; i++) { const v = sqrt(2.35 ** 2 - (i * 0.75) ** 2); s.bar(IRON, bW.at(r[0] + i * 0.75, r[1] - v, 0.45), bW.at(r[0] + i * 0.75, r[1] + v, 0.45), 0.06); }
      // The brick rises to a gable.
      k.slab(BRICK, bW, [[-h, 21], [h, 21], [h, 21.05], [U(cy), 25.6], [-h, 20.6 + 0.45]], -0.6, 0); k.slab(BRICK, bW, [[U(2.6), 21], [U(-7.6), 21], [U(-7.6), 23.8], [U(cy), 25.7], [U(2.6), 23.8]], 0, 0.35);
      for (const y of [15, 10.8, 3.6, -8.6, -16, -18.4]) { const u = U(y), w = abs(y - cy) > 12 ? 1.1 : 0.75; k.block(BRICK, bW, u - w, u + w, LOW, 15.5, 0, 1.6); k.block(BRICK, bW, u - w, u + w, 15.5, 20.2, 0, 0.9); s.quad(TILE, bW.at(u - w, 15.4, 1.7), bW.at(u + w, 15.4, 1.7), bW.at(u + w, 16.6, 0.8), bW.at(u - w, 16.6, 0.8)); }
      for (const [g, e] of [[bN, 1], [bS, -1]]) { k.wall(BRICK, g, -7.5, 7.5, LOW, 21, 0, [round1(g, -3.3, 14.5, 18, 1.2), round1(g, 3.3, 14.5, 18, 1.2), round1(g, 0, 5, 9, 1.4)]); bands(g); for (const u of [-6.6, 0 + e * 0.01, 6.6]) if (abs(u) > 1) k.block(BRICK, g, u - 0.9, u + 0.9, LOW, 18, 0, 1.4); brackets(g, 21); } bands(bW, 0, []); k.wall(BRICK, bE, -h, h, 9, 21, 0);
      pitched(k, b, 21, 25.5, "x", cy, { ends: [0, 0.3] }); }
    // The nave: a high middle part between lower aisles.
    { const x0 = -36, x1 = 12.6, hi = [cy - 11, cy + 10.8], lo = [cy - 16.2, cy + 15.9]; for (const [e, y, z] of [[1, hi[1], lo[1]], [-1, hi[0], lo[0]]]) {
        const g = sides(box(x0, x1, hi[0], hi[1]))[e > 0 ? 2 : 0], a = sides(box(x0, x1, lo[0], lo[1]))[e > 0 ? 2 : 0], h = g.long / 2, n = 10, st = g.long / n, us = Array.from({ length: n }, (_, i) => -h + st * (i + 0.5));
        k.wall(BRICK, g, -h, h, 10, 19.8, 0, us.map((u) => round1(g, u, 13.6, 17, 1.5))); for (const u of us) frame(k, BLOCKS, g, u, 13.6, 17, 1.5, 0.75, 0.3, 0.12); brackets(g, 19.8);
        k.wall(BRICK, a, -h, h, LOW, 9.4, 0, us.map((u) => round1(a, u, 3.6, 7.6, 1.6))); for (const u of us) frame(k, BLOCKS, a, u, 3.6, 7.6, 1.6, 0.8, 0.4, 0.14); bands(a, h, [1, 2.2]); for (let i = 0; i <= n; i++) { const u = -h + st * i; k.block(BLOCKS, a, max(-h, u - 0.5), Math.min(h, u + 0.5), LOW, 8.6, 0, 0.8); } brackets(a, 9.4);
        const p = e > 0 ? [P(x1, z + 0.6, 9.3), P(x0, z + 0.6, 9.3), P(x0, y, 11.3), P(x1, y, 11.3)] : [P(x0, z - 0.6, 9.3), P(x1, z - 0.6, 9.3), P(x1, y, 11.3), P(x0, y, 11.3)]; s.quad(TILE, ...p); }
      pitched(k, [x0, x1, hi[0], hi[1]], 19.8, 23.6, "x", cy, { gable: false }); }
    // The transept, almost as long as the nave.
    { const b = [12.6, 37.6, -34, 28.8], [tS, tE, tN, tW] = sides(box(...b)); for (const g of [tS, tN]) { const us = [-8.6, -3, 3, 8.6]; k.wall(BRICK, g, -12.5, 12.5, LOW, 20, 0, [...us.map((u) => round1(g, u, 4.4, 9, 1.6)), ...us.map((u) => round1(g, u, 12.2, 15.6, 1.4))]); for (const u of us) { frame(k, BLOCKS, g, u, 4.4, 9, 1.6, 0.8, 0.4, 0.14); frame(k, BLOCKS, g, u, 12.2, 15.6, 1.4, 0.7, 0.35, 0.12); } for (const u of [-11.7, -5.8, 0, 5.8, 11.7]) k.block(BLOCKS, g, u - 0.65, u + 0.65, LOW, 17, 0, 0.9); bands(g); k.block(BLOCKS, g, -12.5, 12.5, 10.4, 10.75, 0, 0.3); brackets(g, 20); }
      for (const [g, dir] of [[tW, -1], [tE, 1]]) for (const [y0, y1] of [[-34, -14], [9, 28.8]]) { const m = (y0 + y1) / 2, u = (y) => (dir > 0 ? y - g.mid[1] : g.mid[1] - y), us = [-6.6, 0, 6.6].map((q) => u(m + q)), [a, c] = [u(y0), u(y1)].sort((p, q) => p - q); k.wall(BRICK, g, a, c, LOW, 20, 0, [...us.map((q) => round1(g, q, 12.4, 15.8, 1.4)), ...(dir < 0 ? us.map((q) => round1(g, q, 4.4, 8.6, 1.5)) : [])]); for (const q of us) frame(k, BLOCKS, g, q, 12.4, 15.8, 1.4, 0.7, 0.35, 0.12); for (const q of [a + 0.6, u(m - 3.3), u(m + 3.3), c - 0.6]) k.block(BLOCKS, g, q - 0.55, q + 0.55, LOW, 17, 0, 0.8); k.row(BLOCKS, g, a, c, 0.95, 0.34, 19.35, 19.8, 0, 0.42); k.block(BLOCKS, g, a, c, 19.8, 20, 0, 0.5); }
      k.wall(BRICK, tE, -14 - tE.mid[1], 9 - tE.mid[1], LOW, 20, 0); k.wall(BRICK, tW, tW.mid[1] - 9, tW.mid[1] + 14, 9, 20, 0);
      // Hipped at both ends.
      { const [x0, x1, y0, y1] = [b[0] - 0.6, b[1] + 0.6, b[2] - 0.6, b[3] + 0.6], c = 25.1, r0 = P(c, b[2] + 9, 24), r1 = P(c, b[3] - 9, 24), q = [P(x0, y0, 19.9), P(x1, y0, 19.9), P(x1, y1, 19.9), P(x0, y1, 19.9)]; s.tri(TILE, q[0], q[1], r0); s.quad(TILE, q[1], q[2], r1, r0); s.tri(TILE, q[2], q[3], r1); s.quad(TILE, q[3], q[0], r0, r1); } }
    // The east end steps down in three rings: apse, walk around it, and nine small chapels.
    const drum = (x, y, r, y0, y1, a, b, n, windows, roof, o = {}) => { const arc = arcPlan(x, y, r, a, b, n), g = sides(arc).slice(0, n); for (const [i, f] of g.entries()) { const h = f.long / 2, [w, lo, hi] = windows ?? []; k.wall(BRICK, f, -h, h, y0, y1, 0, windows && i % (o.every ?? 1) === (o.first ?? 0) ? [round1(f, 0, lo, hi, w, { deep: 0.35 })] : []); if (windows && i % (o.every ?? 1) === (o.first ?? 0)) frame(k, BLOCKS, f, 0, lo, hi, w, w / 2, 0.28, 0.1); k.block(BLOCKS, f, -h - 0.05, h + 0.05, y1 - 0.35, y1, 0, 0.45); k.row(BLOCKS, f, -h, h, 0.9, 0.3, y1 - 0.75, y1 - 0.35, 0, 0.35); if (o.bands) for (const z of o.bands) k.pane(BLOCKS, f, -h, h, z, z + 0.4, 0.04); if (y0 < 0) { const q = f.at(-h, 0, 0); k.turned(BLOCKS, q[0], -q[2], [[0.24, y0], [0.24, y1 - 0.4]], 6); } }
      const out = arcPlan(x, y, r + 0.55, a, b, n), inn = arcPlan(x, y, roof[0], a, b, n); for (let i = 0; i < n; i++) { const [p, q, u, v] = [out[i], out[i + 1], inn[i + 1], inn[i]]; if (roof[0] < 0.1) s.tri(TILE, P(...p, y1), P(...q, y1), P(x, y, roof[1])); else s.quad(TILE, P(...p, y1), P(...q, y1), P(...u, roof[1]), P(...v, roof[1])); } };
    { const X = 43.2; const b = [37.6, X, cy - 8.3, cy + 8.3], [cS, , cN] = sides(box(...b)); for (const g of [cS, cN]) { k.wall(BRICK, g, -2.8, 2.8, 11, 20.6, 0, [round1(g, 0, 15, 18.4, 1.4)]); brackets(g, 20.6); } pitched(k, b, 20.6, 22.8, "x", cy, { gable: false, ends: [0, 0] }); k.wall(BRICK, sides(box(...b))[1], -8.3, 8.3, 14, 20.6, 0); s.tri(BRICK, P(X, cy - 8.3, 20.6), P(X, cy + 8.3, 20.6), P(X, cy, 22.8));
      drum(X, cy, 6.4, 11, 19.6, -90, 90, 9, [1.4, 14.8, 17.8], [0, 21.6], { every: 2 }); drum(X, cy, 11.4, LOW, 12, -90, 90, 15, [1.3, 7.4, 10.4], [6.4, 13.8], { every: 3, first: 1, bands: [1, 2.2, 3.4] });
      { const y0 = cy - 11.4, y1 = cy + 11.4; for (const [e, y] of [[-1, y0], [1, y1]]) { const g = sides(box(37.6, X, y0, y1))[e < 0 ? 0 : 2]; k.wall(BRICK, g, -2.8, 2.8, LOW, 12, 0, [round1(g, 0, 7.4, 10.4, 1.3)]); const q = e < 0 ? [P(37.6, y - 0.5, 12), P(X, y - 0.5, 12), P(X, cy - 8.3, 13.8), P(37.6, cy - 8.3, 13.8)] : [P(X, y + 0.5, 12), P(37.6, y + 0.5, 12), P(37.6, cy + 8.3, 13.8), P(X, cy + 8.3, 13.8)]; s.quad(TILE, ...q); } }
      for (const [a, d] of [[0, 12.4], [40, 11.6], [-40, 11.6], [80, 11.2], [-80, 11.2]]) { const t = (a * PI) / 180; drum(X + d * cos(t), cy + d * sin(t), a ? 2.9 : 3.3, LOW, 8.4, a - 100, a + 100, 9, [0.95, 3.6, 6.2], [0, 10.6], { every: 3, first: 1, bands: [0.9, 2.1] }); }
      for (const y of [-26.4, -18, 13.2, 21.4]) drum(37.4, y, 3.4, LOW, 8.4, -90, 90, 7, [0.95, 3.6, 6.2], [0, 10.8], { every: 3, first: 0, bands: [0.9, 2.1] }); }
    // The bell tower: five storeys that each step in a little, with round arches below and angled ones above, then a stone spire.
    { const X = 26.4, Y = cy, oct = (r) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) * PI) / 4; return [X + (r / cos(PI / 8)) * cos(a), Y + (r / cos(PI / 8)) * sin(a)]; }); s.skin(BRICK, [[9, 19], [7.2, 24.6]].map(([r, y]) => lift(oct(r), y)), { cap: true });
      const tiers = [[6.5, 24.4, 30.2], [6.15, 30.2, 35.8], [5.8, 35.8, 41.2], [5.35, 41.2, 46.2], [4.95, 46.2, 50.6]]; for (const [i, [r, y0, y1]] of tiers.entries()) { for (const f of sides(oct(r))) { const h = f.long / 2, w = h * 0.62, pointed = i > 2, o = pointed ? { rise: w * 0.72 } : {}; k.wall(BRICK, f, -h, h, y0, y1, 0, [-1, 1].map((e) => round1(f, e * h * 0.42, y0 + 1, y1 - 1, w, { deep: 0.7, frame: BRICK, glass: "metal #2f2723", ...o }))); for (const u of [-h * 0.83, 0, h * 0.83]) k.block(BLOCKS, f, u - 0.13, u + 0.13, y0 + 1, y1 - 1 - w / 2, -0.1, 0.16); k.block(BLOCKS, f, -h - 0.05, h + 0.05, y1 - 0.35, y1, 0, 0.32); k.block(BLOCKS, f, -h, h, y0 + 0.75, y0 + 0.95, 0, 0.14); } k.lid(TILE, oct(r + 0.1), y1); }
      for (const f of sides(oct(4.95))) { const h = f.long / 2; k.block(BRICK, f, -h, h, 50.6, 51.5, -0.3, 0.1); k.row(BRICK, f, -h, h, 0.9, 0.35, 51.5, 52.3, -0.25, 0.05); k.block(BLOCKS, f, -h, h, 52.3, 52.5, -0.35, 0.15); } for (const [x, y] of oct(4.95)) k.square(BLOCKS, x, y, [[0.3, 51], [0.3, 53.2], [0.03, 54.4]]);
      const SPIRE = "stone #b3a793"; s.skin(SPIRE, [[3.3, 50.7], [3.1, 52.2], [2.5, 55.5], [1.2, 63], [0.3, 69.2]].map(([r, y]) => lift(oct(r), y)), { cap: true }); k.turned("metal #8c7a4a", X, Y, [[0.12, 69.2], [0.4, 69.6], [0.12, 70]], 8); s.bar(IRON, P(X, Y, 69.8), P(X, Y, 71.6), 0.09); s.bar(IRON, P(X, Y - 0.5, 71), P(X, Y + 0.5, 71), 0.09); }
    k.turn(31.13); return save(k, "basilique-saint-sernin", "Basilique Saint-Sernin", "w260584755", at, "The outline is from OpenStreetMap. The west block, nave, aisles, transept, apse and tower follow IGN's laser scan, which has the spire's tip at 71 m. Each storey of the tower is as wide as the scan shows it at that height. Arches, stone bands, the small chapels' windows and colors are estimated from openly licensed photos on Wikimedia Commons, and no carving is copied.");
  },
  /** The front of the Capitole, on the square: brick and stone, eight pink marble columns and three pediments. The roofs behind it are in buildings/r367073.json. */
  async capitole() {
    const at = [43.6044383, 1.4439354], k = masonry(), { s } = k, X = (px) => (px - 546) / 8.92, LIME = "ashlar #e2d6bd", CREAM = "stone #e6dcc6", PINK = "stone #c08a7c", RED = "brick #b5654a", LOW = -1;
    // Flat parts of the front: from and to in meters right of the middle, and how far each stands out. All three pavilions come forward.
    const PLANES = [[-53, -37.8, 1.6], [-37.8, -11.7, 0.15], [-11.7, 11.7, 2.55], [11.7, 37.6, 0.15], [37.6, 53, 2.1]], f = { at: (u, y, d = 0) => [-d, y, u] };
    const WINDOWS = [[131, 188], [230, 267, 304, 342, 379, 425], [489, 602], [667, 713, 750, 788, 825, 861], [904, 960]].map((l) => l.map(X)), GATES = [X(753), X(792), X(965)];
    PLANES.forEach(([a, b, d], i) => {
      const us = WINDOWS[i], mid = i === 2, pane = (o) => ({ side: LIME, deep: 0.4, ...o }), glazed = (h, e) => { k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1, e); const c = (h.u0 + h.u1) / 2; k.block(CREAM, f, c - 0.05, c + 0.05, h.y0, h.y1 - 0.1, e, e + 0.08); for (let y = h.y0 + 0.9; y < h.y1 - 0.5; y += 0.9) k.block(CREAM, f, h.u0, h.u1, y, y + 0.07, e, e + 0.06); };
      const gate = (u) => GATES.some((g) => abs(g - u) < 1), low = us.map((u) => pane(gate(u) ? { u0: u - 1.35, u1: u + 1.35, y0: 0, y1: 4.7, arch: true, fill: (h, e) => k.pane("wood #5a3a2c", f, h.u0, h.u1, h.y0, h.y1, e) } : { u0: u - 0.85, u1: u + 0.85, y0: 1.1, y1: 4.4, arch: true, rise: 0.5, fill: glazed }));
      if (mid) low.push(pane({ u0: -1.75, u1: 1.75, y0: 0, y1: 5.5, arch: true, deep: 1.2, fill: (h, e) => k.pane("wood #3c2a22", f, h.u0, h.u1, h.y0, h.y1, e) }));
      k.wall(RED, f, a, b, LOW, 6.1, d, low);
      // The ground floor is striped with stone, between its openings.
      for (let y = 0.2; y < 5.9; y += 0.86) { let u = a; for (const h of [...low.filter((h) => y + 0.36 > h.y0 && y < h.y1), { u0: b, u1: b }].sort((p, q) => p.u0 - q.u0)) { if (h.u0 - 0.12 > u + 0.05) k.block(LIME, f, u, h.u0 - (h.u0 === b ? 0 : 0.12), y, y + 0.36, d, d + 0.07); u = h.u1 + 0.12; } }
      k.wall(RED, f, a, b, 6.1, 17.4, d, [...us.flatMap((u) => [pane({ u0: u - 0.9, u1: u + 0.9, y0: 7.2, y1: 10.9, arch: true, rise: 0.45, fill: glazed }), pane({ u0: u - 0.8, u1: u + 0.8, y0: 12.3, y1: 14.8, arch: true, rise: 0.35, fill: glazed })]), ...(mid ? [pane({ u0: -1.35, u1: 1.35, y0: 7.2, y1: 12, arch: true, deep: 0.7, fill: glazed })] : [])]);
      for (const u of us) { for (const [w, y0, y1] of [[0.9, 7.2, 10.9], [0.8, 12.3, 14.8]]) { k.block(LIME, f, u - w - 0.28, u - w, y0 - 0.1, y1 - 0.2, d, d + 0.12); k.block(LIME, f, u + w, u + w + 0.28, y0 - 0.1, y1 - 0.2, d, d + 0.12); k.block(LIME, f, u - w - 0.35, u + w + 0.35, y1, y1 + 0.32, d, d + 0.2); } k.block(LIME, f, u - 1.3, u + 1.3, 6.9, 7.15, d, d + 0.85); k.block(IRON, f, u - 1.25, u + 1.25, 7.95, 8.02, d + 0.72, d + 0.79); k.row(IRON, f, u - 1.25, u + 1.25, 0.26, 0.05, 7.15, 7.95, d + 0.73, d + 0.78); }
      // The returns where a pavilion comes forward.
      for (const [e, side] of [[a, -1], [b, 1]]) { const n = PLANES[i + side]?.[2] ?? -0.6; if (n < d) { const v = [[e, d], [e, n]].map(([u, q]) => (y) => f.at(u, y, q)), q = [v[0](LOW), v[1](LOW), v[1](17.4), v[0](17.4)]; s.quad(RED, ...(side > 0 ? q : q.reverse())); } }
      // Ledges: over the ground floor, under the attic, and a deep cornice.
      const run = (m, y0, y1, out) => k.block(m, f, a - (i === 0 ? out * 0.5 : 0), b + (i === 4 ? out * 0.5 : 0), y0, y1, d - 0.1, d + out); run(LIME, 6.1, 6.6, 0.3); run(CREAM, 6.6, 6.92, 0.6); run(LIME, 15.9, 16.3, 0.3); run(mid ? CREAM : LIME, 16.3, 17.1, 0.18); run(LIME, 17.1, 17.45, 0.55); run(CREAM, 17.45, 17.75, 0.95); k.row(LIME, f, a + 0.1, b - 0.1, 0.62, 0.26, 16.85, 17.1, d, d + 0.45);
      // Flat pilasters between the windows, and pairs at the ends.
      const flat = (u, w = 0.42) => { k.block(LIME, f, u - w - 0.1, u + w + 0.1, 6.92, 7.5, d, d + 0.3); k.block(LIME, f, u - w, u + w, 7.5, 15.1, d, d + 0.2); k.block(CREAM, f, u - w - 0.12, u + w + 0.12, 15.1, 15.9, d, d + 0.34); };
      if (!mid) { for (let j = 0; j + 1 < us.length; j++) { const c = (us[j] + us[j + 1]) / 2, g = us[j + 1] - us[j]; if (g > 4.8) { flat(c - 0.62); flat(c + 0.62); } else flat(c); } for (const u of i % 4 ? [a + 0.6, b - 0.6] : [a + 0.6, a + 1.9, b - 1.9, b - 0.6]) flat(u); }
      else for (const c of [-10.35, -8.95, -3.75, -2.45, 2.45, 3.75, 8.95, 10.35]) { const q = f.at(c, 0, d + 0.62); k.block(LIME, f, c - 0.62, c + 0.62, 6.92, 8, d, d + 1.2); k.turned(PINK, q[0], -q[2], [[0.56, 8], [0.54, 8.3], [0.46, 8.4], [0.46, 11], [0.39, 14.7]], 14); k.turned(CREAM, q[0], -q[2], [[0.4, 14.7], [0.44, 15], [0.62, 15.75]], 12); k.block(CREAM, f, c - 0.64, c + 0.64, 15.75, 15.95, d, d + 1.25); }
      if (mid) { k.block(LIME, f, a, b, 15.9, 17.1, d, d + 1.15); k.block(CREAM, f, a - 0.2, b + 0.2, 17.1, 17.6, d, d + 1.7); }
      // A stone rail along the roof, with a plain pedestal and urn over each end.
      if (!mid) { const g = i % 4 === 0; const parts = g ? [[a, a + 3], [b - 3, b]] : [[a, b]]; for (const [p, q] of parts) { k.block(LIME, f, p, q, 17.75, 18.05, d - 0.3, d + 0.35); k.row(CREAM, f, p, q, 0.5, 0.24, 18.05, 19, d - 0.12, d + 0.14); k.block(LIME, f, p, q, 19, 19.25, d - 0.28, d + 0.32); } for (const u of [a + 0.7, b - 0.7]) { k.block(LIME, f, u - 0.6, u + 0.6, 17.75, 19.5, d - 0.5, d + 0.45); const q = f.at(u, 0, d); k.turned(CREAM, q[0], -q[2], [[0.3, 19.5], [0.22, 19.8], [0.5, 20.4], [0.42, 20.8], [0.15, 21.1], [0.05, 21.4]], 10); } }
      // Curved pediments over the outer pavilions.
      if (i % 4 === 0) { const c = i ? us[1] - 0.6 : us[0] + 0.5, r = 4.3, n = 16, arc = (R, h) => Array.from({ length: n + 1 }, (_, j) => { const v = PI - (j * PI) / n; return [c + R * cos(v), 17.75 + h * sin(v)]; }); k.slab(RED, f, arc(r, 2.3).reverse(), d - 0.6, d + 0.1); const o = arc(r + 0.55, 2.85), m = arc(r, 2.3); for (let j = 0; j < n; j++) { s.quad(CREAM, f.at(...o[j + 1], d + 0.7), f.at(...o[j], d + 0.7), f.at(...m[j], d + 0.7), f.at(...m[j + 1], d + 0.7)); s.quad(CREAM, f.at(...o[j], d + 0.7), f.at(...o[j + 1], d + 0.7), f.at(...o[j + 1], d - 0.8), f.at(...o[j], d - 0.8)); s.quad(CREAM, f.at(...m[j + 1], d + 0.7), f.at(...m[j], d + 0.7), f.at(...m[j], d), f.at(...m[j + 1], d)); } k.block(LIME, f, c - 0.9, c + 0.9, 20.4, 21.5, d - 0.6, d + 0.4); }
    });
    // The middle pediment, plain inside, and the clock below it.
    { const d = 3.7, w = 12, y = 17.6, top = 22.1; k.slab(RED, f, [[-w, y], [w, y], [0, top]], 0.4, d); for (const e of [-1, 1]) { const a = f.at(e * (w + 0.5), y + 0.15, d + 0.15), b = f.at(0, top + 0.35, d + 0.15); s.bar(CREAM, a, b, 0.5, 0.9); s.quad(TILE, ...(e > 0 ? [f.at(w + 0.5, y + 0.3, d), f.at(w + 0.5, y + 0.3, -6), f.at(0, top + 0.55, -6), f.at(0, top + 0.55, d)] : [f.at(-w - 0.5, y + 0.3, -6), f.at(-w - 0.5, y + 0.3, d), f.at(0, top + 0.55, d), f.at(0, top + 0.55, -6)])); } k.hoop(CREAM, f, [0, 19.4], [[1.15, d], [1.15, d + 0.3], [0.8, d + 0.3], [0.7, d + 0.12], [0.01, d + 0.12]], 24); k.slab(CREAM, f, [[-5.6, 17.95], [-1.7, 17.95], [-1.7, 19.6]], d, d + 0.14); k.slab(CREAM, f, [[1.7, 17.95], [5.6, 17.95], [1.7, 19.6]], d, d + 0.14); k.block(LIME, f, -3, 3, 21.6, 22.9, 0.8, 2.8); k.block(LIME, f, -1.6, 1.6, 22.9, 24.2, 1, 2.6);
      for (const e of [-1, 1]) { k.block(LIME, f, e * 10.6 - 1, e * 10.6 + 1, 17.75, 19.7, 1.4, 3.2); const q = f.at(e * 10.6, 0, 2.3); k.turned(CREAM, q[0], -q[2], [[0.6, 19.7], [0.4, 20.2], [0.75, 21], [0.55, 21.6], [0.1, 22.3]], 10); }
      const c = [0, 14.05], q = 2.55; k.hoop(LIME, f, c, [[1.35, q], [1.35, q + 0.35], [1.02, q + 0.35], [1, q + 0.2]], 28); k.hoop("stone #f4f1e8", f, c, [[1, q + 0.2], [0.01, q + 0.2]], 28); for (let i = 0; i < 12; i++) { const v = (i * PI) / 6; s.bar(IRON, f.at(0.78 * cos(v), c[1] + 0.78 * sin(v), q + 0.24), f.at(0.92 * cos(v), c[1] + 0.92 * sin(v), q + 0.24), 0.07, 0.04); } s.bar(IRON, f.at(0, c[1], q + 0.27), f.at(0.5, c[1] + 0.25, q + 0.27), 0.1, 0.04); s.bar(IRON, f.at(0, c[1], q + 0.27), f.at(-0.12, c[1] + 0.75, q + 0.27), 0.07, 0.04); k.block(LIME, f, -2.6, 2.6, 6.9, 7.2, q, q + 1.7); k.row(IRON, f, -2.5, 2.5, 0.26, 0.05, 7.2, 8, q + 1.55, q + 1.6); k.block(IRON, f, -2.5, 2.5, 8, 8.07, q + 1.53, q + 1.63); }
    k.turn(8.86); return save(k, "facade-du-capitole", "Capitole", "r11148976", at, "Only the front on the square. Where each pavilion starts and how far it stands out come from OpenStreetMap, and heights from IGN's laser scan. Windows, columns, stripes, rail, clock and colors are estimated from openly licensed photos on Wikimedia Commons. The carved figures on the roof are left out, with plain stone blocks in their place.", { open: true });
  },
  /** The other three sides of the Capitole: the back, on Square Charles-de-Gaulle, with two pavilions under curved pediments and a portico between them, and the two side streets. */
  async back() {
    const at = [43.6044383, 1.4439354], k = masonry(), { s } = k, LIME = "ashlar #e0d2b4", CREAM = "stone #e8dcc2", RED = "brick #b5654a", D = 0.4, a0 = (8.86 * PI) / 180;
    // The outline, counterclockwise from the southwest corner, in meters east and north of the middle of the front.
    const RING = [[0.2, -52.9], [11.1, -53.2], [45.8, -53.6], [50.9, -53.2], [52.9, -51], [54.1, -48.4], [53.9, -35.1], [52.7, -32.7], [51.5, -30.7], [51.2, -11.7], [51.7, -11.5], [51.7, 2.2], [51.1, 2.4], [50.9, 21.1], [52.7, 23.3], [54, 25.4], [53.6, 38.9], [52.2, 41.1], [51, 42.8], [31.6, 46.8], [2.2, 53.1], [0.7, 54]];
    const G = sea(spot(at, [57 * cos(a0), 57 * sin(a0)])) - sea(at), Y = (h) => h + G, LOW = Y(-1.2);
    const walls = RING.slice(0, -1).map((p, i) => { const q = RING[i + 1], long = hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / long, (q[1] - p[1]) / long], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; return { long, at: (u, y, d = 0) => [m[0] + t[0] * u + t[1] * d, y, -(m[1] + t[1] * u - t[0] * d)] }; });
    // How many windows each wall has. The two pavilions and the portico have a top of their own.
    const KIND = { 0: { n: 3 }, 1: { n: 9 }, 5: { n: 3, top: "curve" }, 8: { n: 5, rail: true }, 10: { n: 5, top: "gable" }, 12: { n: 5, rail: true }, 15: { n: 3, top: "curve" }, 18: { n: 5 }, 19: { n: 8 } };
    walls.forEach((f, i) => {
      const o = KIND[i] ?? { n: 0 }, h = f.long / 2, st = f.long / max(1, o.n), us = Array.from({ length: o.n }, (_, j) => -h + st * (j + 0.5)), portico = o.top === "gable", d = i === 12 ? D + 0.45 : D, w = min(0.85, st * 0.25), pane = (x) => ({ side: LIME, deep: 0.35, ...x });
      const glazed = (g, e) => { k.pane(GLASS, f, g.u0, g.u1, g.y0, g.y1, e); const c = (g.u0 + g.u1) / 2; k.pane(CREAM, f, c - 0.05, c + 0.05, g.y0, g.y1, e + 0.05); for (let y = g.y0 + 0.9; y < g.y1 - 0.4; y += 0.9) k.pane(CREAM, f, g.u0, g.u1, y, y + 0.06, e + 0.05); };
      // The ground floor, striped with stone between round arches.
      const doors = us.map((u, j) => pane({ u0: u - w - 0.2, u1: u + w + 0.2, y0: Y((j + i) % 3 === 1 ? 0 : 1.1), y1: Y(5), arch: true, fill: (j + i) % 3 === 1 ? (g, e) => k.pane(DOOR, f, g.u0, g.u1, g.y0, g.y1, e) : glazed })); k.wall(RED, f, -h, h, LOW, Y(6.2), d, doors);
      for (let y = Y(0.3); y < Y(6); y += 0.9) { let u = -h; for (const g of [...doors.filter((g) => y + 0.4 > g.y0 && y < g.y1), { u0: h, u1: h, end: true }]) { const to = g.end ? h : g.u0 - 0.12; if (to > u + 0.05) k.block(LIME, f, u, to, y, y + 0.42, d, d + 0.07); u = g.u1 + 0.12; } }
      for (const g of doors) k.block(CREAM, f, (g.u0 + g.u1) / 2 - 0.24, (g.u0 + g.u1) / 2 + 0.24, g.y1 - 0.1, g.y1 + 0.75, d, d + 0.2);
      // Two floors of windows between flat pilasters.
      const rows = portico ? [] : us.flatMap((u) => [pane({ u0: u - w, u1: u + w, y0: Y(7.9), y1: Y(11.6), arch: true, rise: 0.4, fill: glazed }), pane({ u0: u - w * 0.92, u1: u + w * 0.92, y0: Y(13.1), y1: Y(15.6), arch: true, rise: 0.3, fill: glazed })]);
      k.wall(o.n ? RED : LIME, f, -h, h, Y(6.2), Y(18.5), d, rows);
      if (!portico) for (const u of us) { for (const [x, y0, y1] of [[w, 7.9, 11.6], [w * 0.92, 13.1, 15.6]]) { for (const e of [-1, 1]) k.block(LIME, f, e < 0 ? u - x - 0.3 : u + x, e < 0 ? u - x : u + x + 0.3, Y(y0 - 0.15), Y(y1 - 0.1), d, d + 0.12); k.block(LIME, f, u - x - 0.36, u + x + 0.36, Y(y1), Y(y1 + 0.34), d, d + 0.2); k.block(LIME, f, u - x - 0.36, u + x + 0.36, Y(y0 - 0.4), Y(y0 - 0.15), d, d + 0.22); }
        k.block(CREAM, f, u - w - 0.55, u + w + 0.55, Y(11.95), Y(12.2), d, d + 0.42); }
      if (o.n && !portico) for (let j = 0; j <= o.n; j++) { const c = max(-h + 0.45, min(h - 0.45, -h + st * j)), x = 0.42; k.block(LIME, f, c - x - 0.1, c + x + 0.1, Y(7), Y(7.7), d, d + 0.32); k.block(LIME, f, c - x, c + x, Y(7.7), Y(15.8), d, d + 0.22); k.block(CREAM, f, c - x - 0.13, c + x + 0.13, Y(15.8), Y(16.6), d, d + 0.38); }
      if (portico) { for (const u of us) { k.pane(GLASS, f, u - w - 0.1, u + w + 0.1, Y(7.6), Y(15), d + 0.04); k.pane(CREAM, f, u - w - 0.1, u + w + 0.1, Y(11.4), Y(11.9), d + 0.09); k.pane(CREAM, f, u - 0.06, u + 0.06, Y(7.6), Y(15), d + 0.08); for (const e of [-1, 1]) k.block(LIME, f, e < 0 ? u - w - 0.4 : u + w + 0.1, e < 0 ? u - w - 0.1 : u + w + 0.4, Y(7.3), Y(15.3), d, d + 0.14); }
        k.block(LIME, f, -h, h, Y(6.2), Y(7.2), d, d + 1.25); for (let j = 0; j <= o.n; j++) { const c = max(-h + 0.5, min(h - 0.5, -h + st * j)), q = f.at(c, 0, d + 0.72); k.square(LIME, q[0], -q[2], [[0.56, Y(7.2)], [0.56, Y(7.6)]], 0); k.turned(CREAM, q[0], -q[2], [[0.55, Y(7.6)], [0.44, Y(7.9)], [0.44, Y(11)], [0.37, Y(15.4)], [0.42, Y(15.6)], [0.6, Y(16.4)]], 12); k.square(CREAM, q[0], -q[2], [[0.58, Y(16.4)], [0.58, Y(16.65)]], 0); } }
      // Ledges, the band under the roof, and the cornice.
      const out = portico ? 1.25 : 0, run = (m, y0, y1, e) => k.block(m, f, -h - (o.n ? 0 : 0.1), h + (o.n ? 0 : 0.1), Y(y0), Y(y1), d - 0.1, d + e); run(LIME, 6.1, 6.6, 0.28); if (!portico) run(CREAM, 6.6, 6.95, 0.55); run(LIME, 16.6, 17.7, 0.2 + out); run(LIME, 17.7, 18.1, 0.55 + out); run(CREAM, 18.1, 18.5, 0.95 + out); if (o.n) k.row(LIME, f, -h, h, 0.8, 0.32, Y(17.4), Y(17.75), d + out, d + out + 0.5);
      const crown = !o.top; if (crown) { k.block(LIME, f, -h, h, Y(18.5), Y(18.85), d - 0.35, d + 0.3); if (o.n) k.row(CREAM, f, -h, h, 0.5, 0.24, Y(18.85), Y(19.75), d - 0.14, d + 0.12); else k.block(LIME, f, -h, h, Y(18.85), Y(19.75), d - 0.14, d + 0.12); k.block(LIME, f, -h, h, Y(19.75), Y(20.05), d - 0.3, d + 0.28); for (let j = 0; j <= o.n && o.n; j++) { const c = max(-h + 0.4, min(h - 0.4, -h + st * j)); k.block(LIME, f, c - 0.36, c + 0.36, Y(18.5), Y(20.2), d - 0.3, d + 0.3); } }
      if (portico) { const e = d + 1.3, W = h + 0.35; k.slab(LIME, f, [[-W, Y(18.5)], [W, Y(18.5)], [0, Y(22)]], d - 0.5, e); for (const v of [-1, 1]) { s.bar(CREAM, f.at(v * (W + 0.4), Y(18.75), e + 0.1), f.at(0, Y(22.3), e + 0.1), 0.45, 0.8); s.quad(TILE, ...(v > 0 ? [f.at(W + 0.4, Y(18.8), e), f.at(W + 0.4, Y(18.8), -5), f.at(0, Y(22.4), -5), f.at(0, Y(22.4), e)] : [f.at(-W - 0.4, Y(18.8), -5), f.at(-W - 0.4, Y(18.8), e), f.at(0, Y(22.4), e), f.at(0, Y(22.4), -5)])); }
        // Relief in the pediment, as plain rounded shapes.
        for (const [u, y, r] of [[0, 19.95, 0.8], [-1.7, 19.6, 0.55], [1.7, 19.6, 0.55], [-3.1, 19.3, 0.38], [3.1, 19.3, 0.38]]) k.hoop(CREAM, f, [u, Y(y)], [[r, e], [r * 0.8, e + 0.2], [0.01, e + 0.28]], 12); }
      if (o.top === "curve") { const e = d + 0.15, W = h - 0.3, n = 18, arc = (R, up, y) => Array.from({ length: n + 1 }, (_, j) => { const v = PI - (j * PI) / n; return [R * cos(v), Y(y) + up * Math.sin(v) ** 0.8]; });
        // The attic: three panels between short pilasters, then the curved pediment with relief.
        k.block(LIME, f, -h, h, Y(18.5), Y(21.6), d - 1, e); for (const u of us) { k.pane("stone #cdbd9c", f, u - st / 2 + 0.75, u + st / 2 - 0.75, Y(19.2), Y(21), e + 0.03); k.block(CREAM, f, u - st / 2 + 0.75, u + st / 2 - 0.75, Y(19), Y(19.2), e, e + 0.1); } for (let j = 0; j <= o.n; j++) { const c = max(-h + 0.4, min(h - 0.4, -h + st * j)); k.block(CREAM, f, c - 0.4, c + 0.4, Y(18.5), Y(21.6), e, e + 0.2); }
        k.block(CREAM, f, -h - 0.2, h + 0.2, Y(21.6), Y(22), d - 1, e + 0.5); k.slab(LIME, f, arc(W, 2.9, 22).reverse(), d - 1, e + 0.05); const p = arc(W + 0.25, 3.35, 22), q = arc(W - 0.35, 2.75, 22); for (let j = 0; j < n; j++) { const [a, b, c, g] = [p[j], p[j + 1], q[j + 1], q[j]]; s.quad(CREAM, f.at(...g, e + 0.5), f.at(...c, e + 0.5), f.at(...b, e + 0.5), f.at(...a, e + 0.5)); s.quad(CREAM, f.at(...a, e + 0.5), f.at(...b, e + 0.5), f.at(...b, d - 1), f.at(...a, d - 1)); s.quad(LIME, f.at(...c, e + 0.5), f.at(...g, e + 0.5), f.at(...g, e), f.at(...c, e)); }
        for (const [u, y, r] of [[0, 23.4, 1], [-1.5, 23, 0.7], [1.5, 23, 0.7], [-2.8, 22.7, 0.5], [2.8, 22.7, 0.5], [-3.9, 22.5, 0.34], [3.9, 22.5, 0.34]]) k.hoop(CREAM, f, [u, Y(y)], [[r, e], [r * 0.8, e + 0.24], [0.01, e + 0.34]], 12);
        for (const v of [-1, 1]) { const c = f.at(v * (h - 0.5), 0, d - 0.2); k.turned(CREAM, c[0], -c[2], [[0.5, Y(22)], [0.32, Y(22.5)], [0.62, Y(23.2)], [0.46, Y(23.7)], [0.08, Y(24.3)]], 10); } }
    });
    k.turn(8.86); return save(k, "capitole-cote-square", "Capitole", "w10157283", at, "The three sides away from the square. The outline is from OpenStreetMap, and the heights of cornice, rail, attics and pediments from IGN's laser scan. Arches, windows, pilasters, columns and relief are estimated from an openly licensed photo by Etiennekd on Wikimedia Commons, and the two side streets repeat the same pattern.", { open: true });
  },
  /** The middle of Place Wilson: the round basin with the marble poet on his rock, the carousel, benches and lamps. */
  async wilson() {
    const at = [43.604855, 1.44738], k = masonry(), { s } = k, MARBLE = "marble #ded9cc", ROCK = "stone #bdb29a", RIM = "stone #a9a496", WATER = "glass #6d8f93", GREEN = "metal #2f4a3c", GOLD = "paint #c9a55a", IVORY = "paint #efe6d0";
    const base = sea(at), Z = (x, y) => sea(spot(at, [x, y])) - base, unit = (v) => { const l = hypot(...v) || 1; return v.map((q) => q / l); }, cross = ([a, b, c], [d, e, g]) => [b * g - c * e, c * d - a * g, a * e - b * d];
    /** A rounded limb through [x, up, z, radius] spots. */
    const limb = (m, pts, n = 9) => { const d = unit(pts.at(-1).slice(0, 3).map((v, i) => v - pts[0][i])), a = unit(cross(d, abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), b = cross(a, d), ring = ([x, y, z, r], e = 0) => Array.from({ length: n }, (_, i) => { const v = (i * 2 * PI) / n; return [0, 1, 2].map((q) => [x, y, z][q] + d[q] * e + r * (a[q] * cos(v) + b[q] * sin(v))); }), p = pts[0], q = pts.at(-1); s.skin(m, [ring([...p.slice(0, 3), 0.01], -p[3] * 0.7), ring([...p.slice(0, 3), p[3] * 0.75], -p[3] * 0.4), ...pts.map((v) => ring(v)), ring([...q.slice(0, 3), q[3] * 0.75], q[3] * 0.4), ring([...q.slice(0, 3), 0.01], q[3] * 0.7)], { cap: false }); };
    k.turned(RIM, 0, 0, [[6.3, -0.4], [6.3, 0.28], [6.2, 0.42], [5.75, 0.46], [5.6, 0.36], [5.6, 0.16]], 48); k.turned(WATER, 0, 0, [[5.62, 0.17], [5.61, 0.2]], 48); k.turned("stone #cfc7b2", 0, 0, [[2.35, 0], [2.35, 0.82], [2.25, 0.9]], 32);
    // The rock, uneven all around.
    s.skin(ROCK, [[2.05, 0.9], [2.0, 1.25], [1.75, 1.7], [1.35, 2.05], [0.8, 2.3]].map(([r, y], j) => Array.from({ length: 16 }, (_, i) => { const v = (i * PI) / 8, w = r * (1 + 0.13 * sin(i * 2.7 + j) + 0.08 * cos(i * 4.3 - j * 2)); return [w * cos(v) * 1.08, y + 0.1 * sin(i * 3.1 + j * 1.7), w * sin(v) * 0.9]; })), { cap: true });
    // The poet sits facing south, one arm on his knee, a book in the other hand; a second figure leans on the rock beside him.
    const M = (...p) => limb(MARBLE, p); M([0, 2.25, -0.1, 0.36], [0, 2.6, -0.12, 0.34], [-0.05, 3.05, -0.08, 0.4], [-0.05, 3.3, -0.08, 0.26]); M([-0.05, 3.42, -0.04, 0.12], [-0.05, 3.58, 0, 0.12]); M([-0.05, 3.62, 0.02, 0.17], [-0.05, 3.8, 0.02, 0.18]); M([0.18, 2.35, 0, 0.24], [0.3, 2.4, 0.75, 0.19]); M([0.3, 2.35, 0.8, 0.17], [0.34, 1.6, 0.95, 0.12], [0.36, 1.5, 1.15, 0.1]); M([-0.2, 2.35, 0, 0.24], [-0.38, 2.55, 0.62, 0.19]); M([-0.38, 2.5, 0.68, 0.17], [-0.5, 1.85, 0.8, 0.12], [-0.52, 1.75, 1, 0.1]);
    M([-0.42, 3.2, -0.05, 0.16], [-0.62, 2.85, 0.2, 0.12], [-0.42, 2.75, 0.6, 0.09]); M([0.34, 3.2, -0.05, 0.16], [0.62, 2.8, 0.1, 0.12], [0.5, 2.62, 0.55, 0.09]); s.bar(MARBLE, [0.32, 2.64, 0.66], [0.72, 2.64, 0.62], 0.1, 0.3); M([-0.3, 2.9, -0.35, 0.3], [-0.5, 2.3, -0.5, 0.42], [-0.6, 1.9, -0.5, 0.4]);
    M([1.0, 2.15, 0.25, 0.26], [0.72, 2.5, 0.2, 0.25]); M([0.68, 2.72, 0.24, 0.14], [0.66, 2.86, 0.26, 0.14]); M([1.05, 2.1, 0.3, 0.27], [1.6, 1.8, 0.5, 0.2], [2.05, 1.5, 0.6, 0.1]); M([0.75, 2.45, 0.4, 0.1], [0.5, 2.25, 0.72, 0.08]);
    for (let i = 0; i < 12; i++) { const v = (i * PI) / 6, x = 3.15 * cos(v), y = 3.15 * sin(v); k.turned("glass #dfe9ea", x, y, [[0.05, 0.18], [0.07, 0.9], [0.1, 1.35], [0.02, 1.55]], 6); }
    // Benches and lamps around the basin.
    for (let i = 0; i < 10; i++) { const v = ((i + 0.5) * PI) / 5, q = [cos(v), sin(v)], x = 9.2 * q[0], y = 9.2 * q[1], g = Z(x, y), B = (u, d, h) => [x + q[0] * d - q[1] * u, g + h, -(y + q[1] * d + q[0] * u)]; s.bar(GREEN, B(-0.95, 0, 0.46), B(0.95, 0, 0.46), 0.42, 0.06); s.bar(GREEN, B(-0.95, 0.24, 0.75), B(0.95, 0.24, 0.75), 0.05, 0.3); for (const u of [-0.8, 0.8]) s.bar(IRON, B(u, 0, 0), B(u, 0, 0.45), 0.07, 0.36); }
    const lamp = (x, y) => { const g = Z(x, y); k.turned(GREEN, x, y, [[0.2, g - 0.2], [0.18, g + 0.5], [0.07, g + 0.7], [0.05, g + 3.3], [0.11, g + 3.4]], 8); k.turned("lamp #f3e6c4", x, y, [[0.12, g + 3.42], [0.19, g + 3.82]], 6); k.turned(GREEN, x, y, [[0.22, g + 3.82], [0.05, g + 4.02], [0.02, g + 4.2]], 6); }; for (let i = 0; i < 6; i++) { const v = (i * PI) / 3 + 0.35; lamp(10.6 * cos(v), 10.6 * sin(v)); }
    // The carousel: a round floor, painted boards around the canopy, and two rings of horses.
    { const [X, Y] = [19.2, 6.8], g = Z(X, Y), at2 = (r, v, h) => [X + r * cos(v), g + h, -(Y + r * sin(v))]; k.turned("paint #8f3a34", X, Y, [[5.5, g - 0.3], [5.5, g + 0.42], [5.35, g + 0.46]], 32); k.turned("wood #a98a62", X, Y, [[5.4, g + 0.46], [5.38, g + 0.48]], 32); k.turned(GOLD, X, Y, [[1.25, g + 0.45], [1.25, g + 5]], 12); k.turned(IVORY, X, Y, [[1.3, g + 1.2], [1.32, g + 2.4]], 12); k.turned(IVORY, X, Y, [[3.4, g + 2.72], [3.4, g + 2.95]], 24);
      const n = 48, wave = (i) => 0.16 * abs(sin((i * PI * 12) / n)); for (let i = 0; i < n; i++) { const [a, b] = [(i * 2 * PI) / n, ((i + 1) * 2 * PI) / n], [p, q] = [wave(i), wave(i + 1)], m = i % 4 < 2 ? IVORY : "paint #d9c08a"; s.quad(m, at2(5.7, a, 4.7 - p), at2(5.7, b, 4.7 - q), at2(5.95, b, 5.6 + q), at2(5.95, a, 5.6 + p)); s.quad(GOLD, at2(5.95, a, 5.6 + p), at2(5.95, b, 5.6 + q), at2(5.98, b, 5.78 + q), at2(5.98, a, 5.78 + p)); s.quad("wood #8a6a4a", at2(5.66, b, 4.7 - q), at2(5.66, a, 4.7 - p), at2(1.2, a, 5), at2(1.2, b, 5)); s.tri("cloth #efece2", at2(5.95, a, 5.74 + p), at2(5.95, b, 5.74 + q), at2(0, 0, 7.5)); }
      for (let i = 0; i < 12; i++) { const v = (i * PI) / 6; s.bar(GOLD, at2(5.2, v, 0.46), at2(5.2, v, 4.75), 0.08); }
      const horse = (r, v, h, m) => { const o = at2(r, v, 0.46 + h), d = [-sin(v), 0, -cos(v)], u = [cos(v), 0, -sin(v)], w = (a, b, c) => [o[0] + d[0] * a + u[0] * c, o[1] + b, o[2] + d[2] * a + u[2] * c], l = (mm, ...p) => limb(mm, p.map(([a, b, c, q]) => [...w(a, b, c), q]), 6); l(m, [-0.45, 0.8, 0, 0.2], [0.4, 0.82, 0, 0.21]); l(m, [0.45, 0.95, 0, 0.14], [0.72, 1.35, 0, 0.1]); l(m, [0.72, 1.4, 0, 0.09], [1, 1.25, 0, 0.06]); for (const e of [-0.1, 0.1]) { l(m, [0.4, 0.7, e, 0.07], [0.75, 0.4, e, 0.05]); l(m, [-0.45, 0.7, e, 0.08], [-0.75, 0.3, e, 0.05]); } s.bar("paint #9c3b3a", w(-0.2, 1.02, 0), w(0.16, 1.02, 0), 0.34, 0.08); s.bar(GOLD, w(0, 0, 0), w(0, 3.9 - h, 0), 0.05); };
      const coat = ["paint #f1ede2", "paint #e4d9c4", "paint #b58a62", "paint #f1ede2", "paint #6a4b39"]; for (let i = 0; i < 12; i++) horse(4.5, ((i + 0.5) * PI) / 6, 0.15 + 0.25 * (i % 3), coat[i % 5]); for (let i = 0; i < 8; i++) horse(2.9, (i * PI) / 4, 0.1 + 0.2 * (i % 2), coat[(i + 2) % 5]); s.bar(GOLD, at2(0, 0, 7.4), at2(0, 0, 8.2), 0.06); }
    return save(k, "jardin-de-la-place-wilson", "Fontaine Goudouli", "w308853332", at, "The basin stands where OpenStreetMap has it, and the carousel where IGN's aerial photo shows it. The marble group, by Alexandre Falguière, who died in 1900, is a simple copy in rounded shapes. Benches, lamps, jets and the carousel's paint are estimated from openly licensed photos by Diego Delso and others on Wikimedia Commons.", { open: true });
  },
  /** The arcades across the square: 29 brick arches under two rows of windows, one long front. */
  async arcades() {
    const at = [43.604438, 1.443935], k = masonry(), { s } = k, f = { at: (u, y, d = 0) => [-91.55 + d, y, -u] }, RED = "brick #b36a50", LIME = "ashlar #e0d3ba", a = -52, b = 52.6, n = 29, st = (b - a) / n, H = 17.6;
    const us = Array.from({ length: n }, (_, i) => a + st * (i + 0.5)), shade = "stone #6f5c50";
    k.wall(RED, f, a, b, -1, 6.2, 0.25, us.map((u) => ({ u0: u - 1.32, u1: u + 1.32, y0: -1, y1: 4.9, deep: 0.8, arch: true, open: true, side: LIME, fill: (h, e) => { k.pane(shade, f, u - st / 2, u + st / 2, 4.95, 5, e - 1.3); k.pane("glass #3c4448", f, u - 1.32, u + 1.32, -1, 4.9, 0.12); } })));
    for (const u of us) { frame(k, LIME, f, u, 0.02, 4.9, 2.64, 1.32, 0.24, 0.4); k.block(LIME, f, u - 0.2, u + 0.2, 4.75, 5.35, 0.25, 0.5); for (const [y0, y1, w] of [[7.4, 10.4, 0.62], [12.2, 14.6, 0.58]]) { k.block("wood #cfc8b6", f, u - w, u + w, y0, y1, 0.25, 0.29); k.pane(GLASS, f, u - w + 0.1, u + w - 0.1, y0 + 0.1, y1 - 0.1, 0.31); for (const e of [-1, 1]) k.block(LIME, f, u + e * (w + 0.12) - 0.12, u + e * (w + 0.12) + 0.12, y0, y1, 0.25, 0.38); k.block(LIME, f, u - w - 0.35, u + w + 0.35, y1, y1 + 0.3, 0.25, 0.55); k.block(LIME, f, u - w - 0.3, u + w + 0.3, y0 - 0.22, y0, 0.25, 0.5); } k.row(IRON, f, u - 0.62, u + 0.62, 0.2, 0.04, 7.4, 8.3, 0.46, 0.5); }
    k.wall(RED, f, a, b, 6.2, H, 0.25, []); for (const [y0, y1, d] of [[6, 6.35, 0.45], [6.35, 6.6, 0.7], [11.2, 11.5, 0.45], [H - 0.8, H - 0.4, 0.5], [H - 0.4, H, 0.95]]) k.block(LIME, f, a, b, y0, y1, 0.2, d); k.row(LIME, f, a, b, 0.9, 0.3, H - 1.05, H - 0.8, 0.25, 0.6);
    for (const u of [a, b]) k.block(LIME, f, u - 0.35, u + 0.35, -1, H - 0.8, 0, 0.42);
    k.turn(8.86); return save(k, "arcades-du-capitole", "Galerie des Arcades", "w237905512", at, "One front for the row of houses across from the Capitole. Its line and length come from OpenStreetMap, and its height from IGN's laser scan. The number of arches, the windows, the ledges and the colors are estimated from openly licensed photos on Wikimedia Commons. Paintings under the arches are left out.", { open: true });
  },
  /** The paving of the square: gray granite with a grid of pink bands, and a plain Occitan cross. */
  async place() {
    const at = [43.6044383, 1.4439354], k = masonry(), { s } = k, t = (8.86 * PI) / 180, world = (x, y) => spot(at, [x * cos(t) - y * sin(t), x * sin(t) + y * cos(t)]), base = sea(at), C = [-49.4, 0.9], R = 7.6;
    // The way down to the car park makes a dip in the ground. The paving goes over it and its edges.
    const Z = (x, y, up) => max(...[[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].map(([a, b]) => sea(world(x + a, y + b)) - (a || b ? 0.12 : 0)), 143.2 - (x + 92) * 0.0075 - 0.12) - base + up, P = (x, y, up) => [x, Z(x, y, up), -y];
    const GRANITE = "stone #857c7a", PINK = "stone #a08478", LINE = "stone #9a8f8a", GOLD = "metal #b08d4a", STEP = 2;
    for (let x = -90; x < -2; x += STEP) for (let y = -54; y < 54; y += STEP) s.quad(GRANITE, P(x, y, 0.2), P(x + STEP, y, 0.2), P(x + STEP, y + STEP, 0.2), P(x, y + STEP, 0.2));
    const strip = (m, [x0, y0], [x1, y1], w, up) => { const l = hypot(x1 - x0, y1 - y0), n = max(1, Math.ceil(l / 2)), u = [(-(y1 - y0) / l) * (w / 2), ((x1 - x0) / l) * (w / 2)]; for (let i = 0; i < n; i++) { const [a, b] = [i / n, (i + 1) / n].map((q) => [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q]); s.quad(m, P(a[0] - u[0], a[1] - u[1], up), P(b[0] - u[0], b[1] - u[1], up), P(b[0] + u[0], b[1] + u[1], up), P(a[0] + u[0], a[1] + u[1], up)); } };
    // Bands about 20 m apart, on both sides of the middle, with thin lines between them.
    for (const o of [-31.5, -10.5, 10.5, 31.5]) { const x = C[0] + o, y = C[1] + o; strip(PINK, [x, -42], [x, 46], 3, 0.24); strip(PINK, [-84, y], [-7, y], 3, 0.245); } for (const o of [-21, -14, 14, 21]) { strip(LINE, [C[0] + o, -42], [C[0] + o, 46], 0.3, 0.23); strip(LINE, [-84, C[1] + o], [-7, C[1] + o], 0.3, 0.23); }
    strip(PINK, [C[0] - 9, C[1]], [C[0] + 9, C[1]], 18, 0.235);
    // Each arm widens to a point, drawn as an outline, with a ball on each of its three tips.
    const arm = [[0.09, 0.09], [0.11, 0.3], [0.17, 0.5], [0.3, 0.7], [0, 0.86], [-0.3, 0.7], [-0.17, 0.5], [-0.11, 0.3], [-0.09, 0.09]];
    for (let q = 0; q < 4; q++) { const g = (q * PI) / 2, at2 = ([a, b]) => [C[0] + R * (a * cos(g) - b * sin(g)), C[1] + R * (a * sin(g) + b * cos(g))]; for (let i = 0; i + 1 < arm.length; i++) strip(GOLD, at2(arm[i]), at2(arm[i + 1]), 0.55, 0.29); for (const [a, b] of [[0.36, 0.74], [0, 0.94], [-0.36, 0.74]]) { const [x, y] = at2([a, b]), v = Array.from({ length: 10 }, (_, i) => P(x + 0.5 * cos((i * PI) / 5), y + 0.5 * sin((i * PI) / 5), 0.29)); for (let i = 1; i + 1 < 10; i++) s.tri(GOLD, v[0], v[i], v[i + 1]); } }
    // The eight tall lamps: a fluted iron column with five lanterns, four on arms and one on top.
    const IRON = "metal #5d6b78", GLOW = "lamp #ffe2a6", lantern = (x, y, z) => { k.turned(IRON, x, y, [[0.05, z - 0.25], [0.14, z]], 6); k.turned(GLOW, x, y, [[0.13, z], [0.25, z + 0.55]], 6); k.turned(IRON, x, y, [[0.29, z + 0.55], [0.12, z + 0.78], [0.03, z + 1]], 6); };
    for (const [la, lo] of [[43.6039453, 1.4431133], [43.6039593, 1.4433367], [43.6039837, 1.4435601], [43.6040162, 1.4437745], [43.6047319, 1.442943], [43.6047601, 1.4431643], [43.6047824, 1.4433856], [43.6048076, 1.4436095]]) {
      const [e, n] = from(at)([la, lo]), x = e * cos(t) + n * sin(t), y = n * cos(t) - e * sin(t), g = Z(x, y, 0.2);
      k.turned(IRON, x, y, [[0.52, g - 0.3], [0.52, g + 0.22], [0.4, g + 0.3], [0.44, g + 0.55], [0.27, g + 0.85], [0.24, g + 1.6], [0.33, g + 1.75], [0.18, g + 1.95], [0.15, g + 4], [0.11, g + 6.6], [0.2, g + 6.75], [0.1, g + 6.95], [0.08, g + 7.7]], 10);
      for (let i = 0; i < 4; i++) { const v = (i * PI) / 2 + PI / 4, X = x + 0.95 * cos(v), Y = y + 0.95 * sin(v); s.bar(IRON, [x, g + 6.65, -y], [x + 0.6 * cos(v), g + 6.55, -(y + 0.6 * sin(v))], 0.08); s.bar(IRON, [x + 0.6 * cos(v), g + 6.55, -(y + 0.6 * sin(v))], [X, g + 6.95, -Y], 0.08); lantern(X, Y, g + 7.15); }
      lantern(x, y, g + 7.95);
    }
    k.turn(8.86); return save(k, "place-du-capitole", "Place du Capitole", "w822116695", at, "The square's edges and the middle of the cross come from OpenStreetMap, and the grid of pink bands from IGN's aerial photo. The cross is the plain traditional Occitan one, not a copy of the artwork laid in the real square. The eight lamps stand where OpenStreetMap has them. Their shape and height are estimated from Place du Capitole, Toulouse.jpg on Wikimedia Commons.", { open: true });
  },
};
for (const [name, make] of Object.entries(WORK)) if (!only || only === name) await make();
