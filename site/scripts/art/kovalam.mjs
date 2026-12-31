// Landmarks of Kovalam, in code: the lighthouse and the granite around it, the boats and parasols on Lighthouse Beach, the rock-cut temple of Vizhinjam, the boats in its harbor, and the cranes, the container yard and a ship of its seaport.
// node site/scripts/art/kovalam.mjs OUT_FOLDER GITHUB_USERNAME [NAMES,OF,MODELS]
// Outlines and places are OpenStreetMap's. Shapes and colors come from openly licensed photos and from Sentinel-2 pictures, listed in places/in/kovalam/SOURCES.md. What is estimated is in each model's notes. Run it after npm run new, because every model stands on the map's own ground.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { inside, METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { apart, landOf, noise } from "./crags.mjs";
import { glb, mix, rect, round, shape } from "./tools.mjs";

const [out, by, only] = process.argv.slice(2), folder = fileURLToPath(new URL("../../../places/in/kovalam/", import.meta.url));
if (!by) throw new Error("Usage: node site/scripts/art/kovalam.mjs OUT_FOLDER GITHUB_USERNAME");
mkdirSync(out, { recursive: true });
const { PI, cos, sin, hypot, floor, max, min, abs } = Math;
const center = JSON.parse(readFileSync(`${folder}place.json`)).center, scene = JSON.parse(readFileSync(`${folder}scene.json`));

/** The same random numbers on every run. */
const dice = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
/** A spot to draw around: places in meters east and north of it, and the ground's height above its own. */
function site(at) {
  const kx = METERS * cos((at[0] * PI) / 180), land = landOf(scene, center, { home: at }), foot = land([0, 0]);
  return { at, foot, to: ([lat, lon]) => [(lon - at[1]) * kx, (lat - at[0]) * METERS], land, up: (q) => land(q) - foot };
}
/** Puts a drawing on the map. `plain` is a simpler drawing for the light shape. */
async function put(id, name, building, at, s, notes, more = {}) {
  if (only && !only.split(",").includes(id)) return;
  const file = `${out}/${id}.glb`, plain = more.plain && `${out}/${id}-plain.glb`;
  writeFileSync(file, glb(s));
  if (plain) writeFileSync(plain, glb(more.plain));
  await addLandmark(folder, file, { building, name, by, source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", at, id, terrainFit: true, notes, ...more, plain }, console.log);
}
/** A direction on the map as steps: `f` meters along it, `r` to its right and `u` up, as east, up and south. `angle` counts clockwise from north. */
const facing = (angle, [e, n], base = 0) => { const a = (angle * PI) / 180, c = cos(a), d = sin(a); return (f, r, u) => [e + f * d + r * c, base + u, -(n + f * c - r * d)]; };
/** A box along such a direction, without its underside. */
const crate = (s, m, p, f0, f1, r0, r1, u0, u1, base = false) => s.skin(m, [u0, u1].map((u) => [p(f0, r0, u), p(f0, r1, u), p(f1, r1, u), p(f1, r0, u)]), { base });

// ---- Granite ----

/** A ball of triangles, split `times` times from an icosahedron. */
function ball(times) {
  const t = (1 + Math.sqrt(5)) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((p) => p.map((k) => k / hypot(1, t)));
  let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let k = 0; k < times; k++) { const mids = new Map(), mid = (a, b) => { const key = a < b ? `${a},${b}` : `${b},${a}`; if (!mids.has(key)) { const p = v[a].map((c, i) => c + v[b][i]), l = hypot(...p); mids.set(key, v.push(p.map((c) => c / l)) - 1); } return mids.get(key); }; f = f.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; }); }
  return { v, f };
}
const BALLS = [0, 1, 2].map(ball);
/** A rounded granite boulder, half sunk into the ground. `long`, `wide` and `high` are half its size, and it lies at `turn`. */
function boulder(s, m, [e, n], ground, long, wide, high, turn, seed, detail) {
  const { v, f } = BALLS[detail], c = cos(turn), d = sin(turn);
  const at = v.map(([x, y, z]) => {
    // Blocky, as granite splits along flat joints, then worn round.
    const k = (0.72 + 0.5 * noise(x * 1.3 + seed, y * 1.3, z * 1.3 + seed)) / max(abs(x), abs(y), abs(z), 0.72) ** 0.55, X = x * k * long, Y = y * k * high, Z = z * k * wide;
    return [e + X * c - Z * d, ground + Y + high * 0.25, X * d + Z * c - n];
  });
  for (const [a, b, q] of f) if (min(at[a][1], at[b][1], at[q][1]) > ground - high * 0.9) s.tri(m, at[a], at[b], at[q]);
}
const TAN = ["#a98a6c", "#9a7c62", "#b3977a", "#8d7562"], GRAY = ["#7d6d61", "#6e6158", "#8a7a6b"], WET = ["#4d443e", "#594f47"];
/** Boulders over a strip of shore. `edge` is the bare rock's outline, `sea` the water's edge, and `many` the number of tries. With `sides`, the boulders come apart into as many drawings, by the direction in which they lie. */
function rocks(p, edges, sea, many, seed, { size = [1.2, 4.4], clear = [], sides = 1 } = {}) {
  const roll = dice(seed), parts = Array.from({ length: sides }, () => ({ near: shape(), plain: shape() })), list = [];
  for (const edge of edges) {
    const xs = edge.map((q) => q[0]), ys = edge.map((q) => q[1]), box = [min(...xs), max(...xs), min(...ys), max(...ys)], share = (box[1] - box[0]) * (box[3] - box[2]);
    for (let i = 0; i < (many * share) / 10000; i++) {
      const q = [mix(box[0], box[1], roll()), mix(box[2], box[3], roll())], t = roll(), turn = roll() * PI, pick = roll(), flat = roll();
      if (!inside(q, edge) || clear.some(([c, r]) => hypot(q[0] - c[0], q[1] - c[1]) < r)) continue;
      const off = apart(q, sea, false), h = p.land(q), low = off < 9 || h < 1.6;
      // Long bare slabs lie at the water, and round boulders are piled above them.
      const r = mix(size[0], size[1], t * t) * (low ? 1.25 : 1), long = r * (low ? 1.7 : 1.15), high = r * (low ? 0.5 : 0.75) * (0.8 + 0.4 * flat), colors = low ? (pick < 0.6 ? WET : GRAY) : pick < 0.7 ? TAN : GRAY;
      if (list.some((o) => hypot(o[0] - q[0], o[1] - q[1]) < (o[2] + r) * 0.62)) continue;
      list.push([...q, r]);
      const m = `stone ${colors[floor(roll() * colors.length)]}`, ground = max(p.up(q), -p.foot - 0.4), { near, plain } = parts[floor(((Math.atan2(q[0], q[1]) / (2 * PI) + 1) % 1) * sides)];
      boulder(near, m, q, ground, long, r, high, turn, i % 97, r > 3.3 ? 2 : 1);
      // People walk on the light shape, so every boulder is in it. Each is a step wider there, which keeps people's eyes outside the detailed stone.
      boulder(plain, m, q, ground, long + 0.4, r + 0.4, high + 0.1, turn, i % 97, 1);
    }
  }
  return { parts, count: list.length };
}
/** Outlines of the map's houses, and its lanes with their widths, within 200 m of a site. */
const pairs = (p, r) => { const kx = METERS * cos((center[0] * PI) / 180), [ox, oy] = [(p.at[1] - center[1]) * kx, (p.at[0] - center[0]) * METERS]; return Array.from({ length: floor(r.length / 2) }, (_, i) => [r[i * 2] / 2 - ox, r[i * 2 + 1] / 2 - oy]); };
const close = (line) => line.some((q) => hypot(...q) < 200), kept = new Map(), once = (key, make) => kept.get(key) ?? kept.set(key, make()).get(key);
const HOUSES = (p) => once(`h${p.at}`, () => scene.buildings.map(([, , ...r]) => pairs(p, r)).filter(close)), LANES = (p) => once(`l${p.at}`, () => scene.roads.map(([w, ...r]) => [w, pairs(p, r)]).filter(([, l]) => close(l)));
/** A coconut palm: a thin leaning trunk, and leaves that arch up and hang down at their tips. */
function palm(s, [e, n], ground, roll, plain) {
  const high = 9 + 7 * roll(), lean = 0.6 + 2.2 * roll(), a = roll() * 2 * PI, TRUNK = "wood #8a7a66", at = (t) => [e + lean * cos(a) * t * t, -(n + lean * sin(a) * t * t)], levels = plain ? [0, 1] : [0, 0.35, 0.7, 1];
  s.skin(TRUNK, levels.map((t) => { const [x, z] = at(t); return round(mix(0.24, 0.13, t), ground - 0.6 + (high + 0.6) * t, plain ? 3 : 5, x, z); }), { cap: false });
  const [x, z] = at(1), top = ground + high, leaves = plain ? 7 : 13;
  for (let i = 0; i < leaves; i++) {
    const b = (i / leaves) * 2 * PI + roll(), up = (i % 3) * 0.5, long = 3.6 + 0.9 * roll(), c = cos(b), d = sin(b), m = `leaf ${["#4d7a34", "#5d8a3c", "#456f30"][i % 3]}`, w = 0.52, rib = (f, y) => [x + c * f * long, top + y, z + d * f * long], side = (q, k) => [q[0] - d * k, q[1] - 0.22, q[2] + c * k];
    const r = [rib(0, 0), rib(0.35, 0.55 + up), rib(0.72, 0.1 + up * 0.8), rib(1, -1.1 + up * 0.7)];
    for (const k of [-w, w]) for (const [A, B, C] of [[r[0], r[1], side(r[1], k)], [r[1], r[2], side(r[2], k * 0.9)], [side(r[1], k), r[1], side(r[2], k * 0.9)], [side(r[2], k * 0.9), r[2], r[3]]]) { s.tri(m, A, B, C); s.tri(m, A, C, B); }
  }
}
// The shoreline from Hawah Beach to the south side of the lighthouse's headland, from OpenStreetMap ways 624296461 and 732511909.
const NORTH = [[8.38715, 76.97604], [8.38713, 76.97592], [8.38727, 76.97565], [8.38715, 76.97554], [8.38698, 76.97547], [8.38681, 76.9754], [8.38673, 76.97556], [8.38662, 76.97573], [8.38647, 76.97578], [8.38629, 76.97576], [8.38605, 76.97585], [8.38608, 76.97597], [8.38621, 76.97611], [8.38638, 76.97623]];
const SOUTH = [[8.38364, 76.97959], [8.38362, 76.97941], [8.38342, 76.97908], [8.38323, 76.97893], [8.38289, 76.97884], [8.38262, 76.97891], [8.38246, 76.97915], [8.38226, 76.97925], [8.38233, 76.9796], [8.38211, 76.97985], [8.3819, 76.97994], [8.38195, 76.98021], [8.3821, 76.98032], [8.38246, 76.9804], [8.38262, 76.98046], [8.38266, 76.98059], [8.38255, 76.9809], [8.3823, 76.98109], [8.3822, 76.9813], [8.38221, 76.98157], [8.38205, 76.98159], [8.3819, 76.98152]];
// Bare rock around the lighthouse, OpenStreetMap way 1175390617.
const BARE = [[8.38289, 76.97884], [8.38277, 76.97885], [8.38262, 76.97891], [8.38252, 76.97906], [8.38246, 76.97915], [8.38228, 76.97922], [8.38226, 76.97925], [8.38232, 76.97952], [8.38233, 76.9796], [8.38231, 76.97966], [8.38211, 76.97985], [8.38195, 76.97991], [8.3819, 76.97994], [8.3819, 76.98003], [8.38195, 76.98021], [8.38199, 76.98027], [8.3821, 76.98032], [8.38246, 76.9804], [8.38262, 76.98046], [8.38237, 76.97999], [8.38244, 76.97976], [8.38246, 76.97941], [8.38263, 76.9793], [8.38293, 76.97924], [8.38311, 76.97924], [8.38343, 76.9793], [8.38354, 76.97937], [8.38356, 76.97959], [8.38364, 76.97959], [8.38362, 76.97941], [8.38342, 76.97908], [8.38323, 76.97893], [8.38314, 76.97889]];
{
  const LIGHT = [8.38289, 76.97965], p = site(LIGHT), SIDES = 6, { parts, count } = rocks(p, [BARE.map(p.to)], SOUTH.map(p.to), 560, 7, { sides: SIDES }), near = shape(), plain = shape();
  // Photos show boulders along the whole foot of the headland, also on the beach's side and east of it.
  const strips = [[[8.38364, 76.97962], [8.38362, 76.97941], [8.38342, 76.97908], [8.38323, 76.97893], [8.38311, 76.97916], [8.38335, 76.97932], [8.38346, 76.97962]], [[8.38262, 76.98046], [8.38266, 76.98059], [8.38255, 76.9809], [8.3823, 76.98109], [8.38222, 76.9813], [8.38221, 76.98157], [8.38232, 76.98157], [8.38238, 76.98128], [8.38265, 76.98105], [8.38281, 76.98062], [8.38275, 76.98044]]], more = rocks(p, strips.map((e) => e.map(p.to)), SOUTH.map(p.to), 620, 19, { size: [1, 3.2], sides: SIDES });
  parts.forEach((part, i) => { for (const k of ["near", "plain"]) for (const [m, t] of more.parts[i][k].sets) part[k].sets.set(m, (part[k].sets.get(m) ?? []).concat(t)); });
  // Coconut palms stand all over the top, off the houses and the lanes.
  const TOP = [[8.38346, 76.97935], [8.38302, 76.97925], [8.38262, 76.97938], [8.38246, 76.97985], [8.38262, 76.98042], [8.383, 76.9808], [8.38372, 76.98068], [8.38385, 76.98015], [8.38352, 76.97968]].map(p.to), roll = dice(23), spots = [];
  for (let i = 0; i < 1500 && spots.length < 110; i++) {
    const q = [mix(-70, 130, roll()), mix(-80, 110, roll())];
    if (!inside(q, TOP) || hypot(...q) < 8.5 || spots.some((o) => hypot(o[0] - q[0], o[1] - q[1]) < 5.2) || HOUSES(p).some((ring) => inside(q, ring) || apart(q, ring) < 2) || LANES(p).some(([w, line]) => apart(q, line, false) < w / 2 + 1.5)) continue;
    spots.push(q); palm(near, q, p.up(q), roll, false); palm(plain, q, p.up(q), roll, true);
  }
  console.log(spots.length, "palms");
  console.log(count + more.count, "boulders at the lighthouse");
  // Boulders stop people or carry them. Each side of the headland is a model of its own, because a model's walls count within the whole outline around it, and the lanes and palms on top must stay out of that.
  for (const [i, part] of parts.filter((q) => q.near.sets.size).entries()) await put(`kovalam-headland-rocks-${i + 1}`, "Lighthouse headland", "w1175390617", LIGHT, part.near, "Drawn in code by site/scripts/art/kovalam.mjs, on the map's own ground. The outline of the bare granite is OpenStreetMap's. The kinds of rock, their sizes and colors follow openly licensed photos, which SOURCES.md lists. Where each boulder lies is made up.", { plain: part.plain, partly: true });
  await put("kovalam-headland-palms", "Lighthouse headland", "w1175390617", LIGHT, near, "Drawn in code by site/scripts/art/kovalam.mjs, on the map's own ground. Photos show coconut palms all over the top. Where each one stands is made up.", { plain, open: true, partly: true });
}
{
  const AT = [8.38668, 76.97588], p = site(AT), cape = [...NORTH, [8.38664, 76.97617], [8.38682, 76.97618]], { parts: [{ near, plain }], count } = rocks(p, [cape.map(p.to), [[8.38586, 76.97539], [8.3857, 76.97526], [8.38532, 76.97532], [8.38512, 76.97558], [8.38526, 76.97578], [8.38543, 76.97582], [8.38573, 76.97572]].map(p.to)], NORTH.map(p.to), 620, 31);
  console.log(count, "boulders north of the beach");
  await put("kovalam-cape-rocks", "Rocks between the beaches", "w732511909", AT, near, "Drawn in code by site/scripts/art/kovalam.mjs, on the map's own ground. The shoreline and the islet are OpenStreetMap's. The kinds of rock, their sizes and colors follow openly licensed photos, which SOURCES.md lists. Where each boulder lies is made up.", { plain });
}

// ---- The lighthouse ----
{
  const AT = [8.38289, 76.97965], s = shape(), RED = "paint #b8312b", WHITE = "paint #efece4", DARK = "metal #4a4f4c", N = 40, H = 29.4;
  /** Half the tower's width at a height: it narrows upward, and flares a little under the balcony. */
  const wide = (y) => mix(3.55, 2.72, min(1, y / 27)) + (y > 27 ? (y - 27) * 0.12 : 0), band = (m, a, b) => s.skin(m, [0, 0.25, 0.5, 0.75, 1].map((t) => round(wide(mix(a, b, t)), mix(a, b, t), N)), { cap: false });
  band(RED, -3, 6); band(WHITE, 6, 12); band(RED, 12, 18.1); band(WHITE, 18.1, 24.2); band(RED, 24.2, H);
  // Small square windows, one above the other.
  for (const [y, a] of [[4.6, 0], [9, 0], [15, 0], [21, 0], [26.6, 0], [9, 2], [15, 2], [21, 2]]) { const q = facing(200 + a * 90, [0, 0]), r = wide(y); crate(s, DARK, q, r - 0.4, r + 0.04, -0.38, 0.38, y - 0.5, y + 0.5, true); crate(s, WHITE, q, r - 0.4, r + 0.12, -0.5, 0.5, y + 0.5, y + 0.62, true); }
  // The balcony with its rail, the white room, the lantern and the red cap.
  s.skin(WHITE, [[3.05, H - 0.5], [3.6, H], [3.6, H + 0.32]].map(([r, y]) => round(r, y, N)));
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * PI; s.skin(DARK, [H + 0.3, H + 1.4].map((y) => rect(3.45 * cos(a), 3.45 * sin(a), 0.07, 0.07, y))); }
  const hoop = (r, y, t) => s.skin(DARK, [round(r, y, N), round(r, y + t, N), round(r - t, y + t, N), round(r - t, y, N), round(r, y, N)], { cap: false });
  for (const y of [0.85, 1.36]) hoop(3.49, H + y, 0.07);
  s.skin(WHITE, [round(1.9, H + 0.3, N), round(1.9, H + 2.5, N)]); s.skin(WHITE, [round(2.3, H + 2.5, N), round(2.3, H + 2.68, N)], { base: true });
  s.skin("glass #9db8bd", [round(1.55, H + 2.6, 16), round(1.55, H + 4.6, 16)]); s.skin("lamp #fff1c4", [round(0.55, H + 2.8, 10), round(0.7, H + 3.5, 10), round(0.5, H + 4.3, 10)]);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; s.skin(WHITE, [H + 2.6, H + 4.6].map((y) => rect(1.58 * cos(a), 1.58 * sin(a), 0.1, 0.1, y))); }
  s.skin("paint #a33a2a", [[1.75, 4.55], [1.8, 4.7], [1.45, 5.35], [0.75, 5.85], [0.22, 6.05], [0.2, 6.35], [0.05, 6.6]].map(([r, y]) => round(r, H + y, 24)), { base: true });
  // The low entrance room at its foot.
  const q = facing(120, [0, 0]); crate(s, RED, q, 2.2, 6.8, -2, 2, -2.5, 3.1); crate(s, WHITE, q, 2.2, 7.05, -2.25, 2.25, 3.1, 3.4, true); crate(s, DARK, q, 6.4, 6.85, -0.6, 0.6, -0.1, 2.2, true);
  await put("kovalam-lighthouse", "Kovalam Lighthouse", "n309907456", AT, s, "Drawn in code by site/scripts/art/kovalam.mjs, as a simple shape. The tower is 36 m tall. Its bands, balcony, lantern and entrance room are measured from openly licensed photos, which SOURCES.md lists, with the tower's height as the scale. Which way the entrance and the windows face is an estimate.");
}

// ---- Boats ----

/** A wooden fishing boat with raised, pointed ends. `f` is along it. `trim` colors the upper board, and `floor` the inside. */
function boat(s, p, { long, wide, deep, lift, hull, trim, floor: inner, seats = 4, plain = false }) {
  const spots = plain ? [-1, -0.55, 0.55, 1] : [-1, -0.86, -0.55, 0, 0.55, 0.86, 1], half = (t) => (wide / 2) * max(0.02, 1 - abs(t) ** 2.6), sheer = (t) => deep + lift * abs(t) ** 3, keel = (t) => (lift + deep) * 0.5 * abs(t) ** 7;
  const rib = (t, k, w, y) => p(t * (long / 2), k * half(t) * w, y);
  for (let i = 0; i + 1 < spots.length; i++) {
    const a = spots[i], b = spots[i + 1];
    for (const k of [-1, 1]) {
      const wall = (m, wa, ya, wb, yb) => { const q = [rib(a, k, wa, ya(a)), rib(b, k, wa, ya(b)), rib(b, k, wb, yb(b)), rib(a, k, wb, yb(a))]; s.quad(m, ...(k < 0 ? q.reverse() : q)); }, mid = (t) => mix(keel(t), sheer(t), 0.66);
      wall(hull, 0.55, keel, 0.94, mid); wall(trim, 0.94, mid, 1, sheer);
      if (plain) continue;
      const deck = (t) => mix(keel(t), sheer(t), 0.3), lip = [rib(a, k, 1, sheer(a)), rib(b, k, 1, sheer(b)), rib(b, k, 0.88, sheer(b)), rib(a, k, 0.88, sheer(a))], side = [rib(a, k, 0.88, sheer(a)), rib(b, k, 0.88, sheer(b)), rib(b, k, 0.6, deck(b)), rib(a, k, 0.6, deck(a))];
      s.quad(trim, ...(k < 0 ? lip.reverse() : lip)); s.quad(inner, ...(k < 0 ? side.reverse() : side));
    }
    s.quad(hull, rib(a, 1, 0.55, keel(a)), rib(a, -1, 0.55, keel(a)), rib(b, -1, 0.55, keel(b)), rib(b, 1, 0.55, keel(b)));
    const y = (t) => mix(keel(t), sheer(t), plain ? 0.8 : 0.3), w = plain ? 0.95 : 0.6;
    s.quad(inner, rib(a, -1, w, y(a)), rib(a, 1, w, y(a)), rib(b, 1, w, y(b)), rib(b, -1, w, y(b)));
  }
  if (!plain) for (let i = 0; i < seats; i++) { const t = -0.6 + (1.2 * i) / (seats - 1), y = sheer(t) - 0.16; crate(s, trim, p, t * (long / 2) - 0.14, t * (long / 2) + 0.14, -half(t) * 0.88, half(t) * 0.88, y - 0.07, y, true); }
}
const HULLS = ["#2f6f9c", "#2b87a0", "#3aa0a0", "#2e7a5a", "#355c8a", "#6b4a36", "#7a5a40", "#2f6f9c"], TRIMS = ["#d8b13c", "#c8452f", "#e6e0d0", "#3fa7b4", "#d9762f", "#4a9a62"], FLOORS = ["#a98d68", "#8f7a5f", "#4f9aa0", "#b79a72"];
/** How high the sea stands on the map, in meters above its zero. */
const SEA = 0.05;

// Rows of boats, moored side by side, on the west and the east side of the harbor.
for (const [id, name, building, at, areas, seed] of [
  ["vizhinjam-harbour-west", "Vizhinjam Fishing Harbour", "n4658659652", [8.37715, 76.9882], [[[8.3779, 76.98835], [8.3785, 76.9888], [8.3780, 76.98945], [8.3774, 76.9896], [8.3766, 76.9890], [8.3761, 76.9882], [8.3764, 76.9876], [8.3769, 76.9875]]], 3],
  ["vizhinjam-harbour-east", "Boats in Vizhinjam harbour", "w967032276", [8.3772, 76.9911], [[[8.3781, 76.9904], [8.3780, 76.9916], [8.3775, 76.9921], [8.3771, 76.9919], [8.3764, 76.9914], [8.3765, 76.9906], [8.3773, 76.9902]]], 11],
]) {
  const p = site(at), s = shape(), plain = shape(), roll = dice(seed); let count = 0;
  const wet = (q) => p.land(q) < 0.12;
  for (const area of areas.map((a) => a.map(p.to))) {
    const taken = [];
    // Each row bends a little, with one boat right beside the next.
    for (let row = 0; row < 1600; row++) {
      let [e, n] = [mix(-130, 130, roll()), mix(-140, 140, roll())], way = 20 + 60 * roll() + (roll() < 0.25 ? 80 : 0);
      const bend = (roll() - 0.5) * 3, many = 5 + floor(roll() * 15);
      for (let k = 0; k < many; k++) {
        const long = 8.6 + 2.6 * roll(), wide = 1.9 + 0.35 * roll(), a = (way * PI) / 180, tips = [-1, 0, 1].map((t) => [e + t * (long / 2 + 1) * sin(a), n + t * (long / 2 + 1) * cos(a)]);
        if (!tips.every((q) => inside(q, area) && wet(q)) || taken.some((o) => tips.some((q) => o[3].some((w) => hypot(q[0] - w[0], q[1] - w[1]) < (o[4] === row ? 1.9 : 4.2))))) { if (k) break; else break; }
        taken.push([e, n, way, tips, row]);
        const look = { long, wide, deep: 0.85, lift: 0.95 + 0.3 * roll(), hull: `paint ${HULLS[floor(roll() * HULLS.length)]}`, trim: `paint ${TRIMS[floor(roll() * TRIMS.length)]}`, floor: `paint ${FLOORS[floor(roll() * FLOORS.length)]}` }, q = facing(way + (roll() - 0.5) * 5, [e, n], SEA - p.foot - 0.3);
        boat(s, q, look); boat(plain, q, { ...look, plain: true }); count++;
        e += 2.35 * cos(a); n -= 2.35 * sin(a); way += bend;
      }
    }
  }
  console.log(name, count, "boats");
  await put(id, name, building, at, s, "Drawn in code by site/scripts/art/kovalam.mjs. The kind of boat, its colors and the rows side by side follow openly licensed photos, which SOURCES.md lists. Sentinel-2 pictures of 2025 and 2026 show on which sides of the harbor the boats lie. The number of boats and where each one lies are made up, and their size of about 10 m is an estimate.", { plain, open: true });
}

// Lighthouse Beach: dark wooden boats and white skiffs drawn up on the sand, and parasols with beds.
{
  const AT = [8.38535, 76.97885], p = site(AT), s = shape(), roll = dice(5), WOOD = "wood #3d332c";
  // The water's edge and the back of the sand, OpenStreetMap way 217049531.
  const sea = [[8.38634, 76.97679], [8.3863, 76.977], [8.38625, 76.97729], [8.38609, 76.97777], [8.38564, 76.97845], [8.38542, 76.97879], [8.38521, 76.979], [8.38494, 76.97925], [8.38449, 76.97957], [8.38401, 76.97965]].map(p.to), sand = [[8.38682, 76.97618], [8.38701, 76.97647], [8.3866, 76.97741], [8.38633, 76.978], [8.38613, 76.97833], [8.38588, 76.97865], [8.38557, 76.979], [8.38513, 76.97944], [8.38486, 76.97966], [8.38453, 76.97986], [8.38416, 76.97999], [8.38386, 76.98], [8.38371, 76.97995], [8.38364, 76.97959], [8.38401, 76.97965], [8.38425, 76.97961], [8.38449, 76.97957], [8.38494, 76.97925], [8.38521, 76.979], [8.38542, 76.97879], [8.38552, 76.97866], [8.38564, 76.97845], [8.38609, 76.97777], [8.38625, 76.97729], [8.3863, 76.977], [8.38634, 76.97679], [8.38636, 76.9765], [8.38638, 76.97623], [8.38664, 76.97617]].map(p.to);
  const legs = sea.slice(1).map((b, i) => [sea[i], b, hypot(b[0] - sea[i][0], b[1] - sea[i][1])]);
  /** A spot `t` meters along the water and `off` meters up the beach, with the direction of the shore. */
  const shore = (t, off) => { for (const [a, b, l] of legs) { if (t <= l) { const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { q: [a[0] + u[0] * t - u[1] * off, a[1] + u[1] * t + u[0] * off], way: (Math.atan2(u[0], u[1]) * 180) / PI }; } t -= l; } return null; };
  const place = (t, off, draw) => { const at = shore(t, off); if (at && inside(at.q, sand)) draw(at.q, at.way); };
  let boats = 0, shades = 0;
  // Photos show the dark boats in a line near the lighthouse's end of the beach.
  for (let i = 0; i < 9; i++) place(196 + i * 13.5, 15 + 2 * (i % 2), (q, way) => { boats++; boat(s, facing(way + 82 + 14 * roll(), q, p.up(q) + 0.1), { long: 9.5 + roll(), wide: 1.9, deep: 0.8, lift: 1.7, hull: WOOD, trim: "wood #4a3e35", floor: "wood #57493d" }); });
  for (let i = 0; i < 5; i++) place(150 + i * 9, 9, (q, way) => { boats++; boat(s, facing(way + 90 + 20 * (roll() - 0.5), q, p.up(q) + 0.05), { long: 5.6, wide: 1.5, deep: 0.6, lift: 0.35, hull: "paint #e6e6e0", trim: ["paint #2f6fae", "paint #c8452f"][i % 2], floor: "paint #7fb0c4", seats: 3 }); });
  const CLOTH = ["#d9503f", "#2f7fa8", "#e8b53a", "#efece2", "#3b9a6d"];
  for (let i = 0; i < 26; i++) place(18 + i * 11.5, 13.5 + 5.5 * (i % 2), (q, way) => {
    if (i > 11 && i % 2 === 0) return;
    shades++; const y = p.up(q), x = q[0], z = -q[1], g = facing(way + 90, q, y);
    s.skin("wood #8a7458", [round(0.04, y - 0.3, 5, x, z), round(0.04, y + 2.2, 5, x, z)]);
    // Eight panels in two colors.
    const c = [CLOTH[i % 5], i % 3 ? "#efece2" : CLOTH[i % 5]], low = round(1.35, y + 1.95, 8, x, z), high = [x, y + 2.42, z]; low.forEach((a, k) => { const b = low[(k + 1) % 8]; s.tri(`cloth ${c[k % 2]}`, a, b, high); s.tri(`cloth ${c[k % 2]}`, b, a, [x, y + 2.36, z]); });
    for (const r of [-0.75, 0.75]) { crate(s, "wood #a9804f", g, -1.6, 0.3, r - 0.3, r + 0.3, 0.24, 0.34, true); s.quad("cloth #3f7f9f", g(0.25, r - 0.28, 0.35), g(0.25, r + 0.28, 0.35), g(0.8, r + 0.28, 0.78), g(0.8, r - 0.28, 0.78)); s.quad("cloth #3f7f9f", g(0.8, r - 0.28, 0.76), g(0.8, r + 0.28, 0.76), g(0.25, r + 0.28, 0.33), g(0.25, r - 0.28, 0.33)); for (const f of [-1.5, 0.2]) for (const k of [-0.25, 0.25]) crate(s, "wood #8a6a42", g, f - 0.03, f + 0.03, r + k - 0.03, r + k + 0.03, -0.2, 0.25); }
  });
  console.log(boats, "boats and", shades, "parasols on the beach");
  await put("lighthouse-beach", "Lighthouse Beach", "w217049531", AT, s, "Drawn in code by site/scripts/art/kovalam.mjs. The sand's outline is OpenStreetMap's. The dark wooden boats, the white skiffs and the parasols follow openly licensed photos, which SOURCES.md lists. How many there are, their sizes and where each one stands are estimates.", { open: true });
}

// ---- The rock-cut temple ----
{
  const AT = [8.38235, 76.99118], s = shape(), ROCK = "stone #8d7a66", RAW = "stone #a87f4e", CUT = "stone #7a6a59", DEEP = "stone #3f362e", FIGURE = "stone #97836d", p = facing(180, [0, 0]);
  // Seen from the front, `r` is to the left of someone who stands before it. The front leans back a little, and the rock is rounded above.
  const W = 2.75, D = 1.95, H = 2.95, door = [-0.42, 0.42, 0.12, 1.72];
  const skin = (a, y) => { const c = cos(a), d = sin(a), t = y / H, k = Math.sqrt(max(0, 1 - max(0, (t - 0.42) / 0.58) ** 2.4)), w = (W - 0.35 * t) * mix(0.34, 1, k), l = D * mix(0.3, 1, k), q = 1 / max(abs(c) ** 5.5 + abs(d) ** 5.5, 0.01) ** (1 / 5.5), rough = 1 + 0.2 * (noise(c * 1.9 + 5, y * 0.8, d * 1.9) - 0.5) + 0.06 * (noise(c * 7, y * 3, d * 7) - 0.5); return [d * q * l * rough, c * q * w * rough]; };
  // The carved front is flat and set into the rock, with its edges running back out to the surface.
  const F = 1.68, N = 96, M = 24, at = (i, j) => { const a = (i / N) * 2 * PI, y = (j / M) * H, [f, r] = skin(a, min(y, H * 0.995)); return [f > 0.9 && abs(r) < 1.72 && y < 2.02 ? min(f, F - 0.03) : f, r, y - (j ? 0 : 0.6)]; };
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
    const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], mid = [0, 1, 2].map((k) => q.reduce((t, v) => t + v[k], 0) / 4);
    // The door stays open.
    if (mid[0] > 0.9 && abs(mid[1]) < 0.9 && mid[2] < 1.85) continue;
    // The side on the viewer's left is freshly broken and ocher.
    const m = mid[1] > 1.6 + 0.9 * noise(mid[0] * 2, mid[2] * 2) && mid[0] < 1.6 && mid[2] < 2.1 + noise(mid[0] * 3, 7) ? RAW : ROCK; s.quad(m, ...q.map((v) => p(...v)));
  }
  { const top = Array.from({ length: N }, (_, i) => at(i, M)), mid = [0, 0, H + 0.04]; top.forEach((q, i) => s.tri(ROCK, p(...q), p(...top[(i + 1) % N]), p(...mid))); }
  const face = (m, r0, r1, u0, u1, f = F) => s.quad(m, p(f, r1, u0), p(f, r0, u0), p(f, r0, u1), p(f, r1, u1));
  face(CUT, -1.6, door[0], -0.6, 1.94); face(CUT, door[1], 1.6, -0.6, 1.94); face(CUT, door[0], door[1], door[3], 1.94); face(CUT, door[0], door[1], -0.6, door[2]);
  // The small cell behind the door.
  const [a, b, y0, y1] = door, B = 0.35; face(DEEP, a, b, y0, y1, B); s.quad(DEEP, p(F, a, y0), p(F, a, y1), p(B, a, y1), p(B, a, y0)); s.quad(DEEP, p(B, b, y0), p(B, b, y1), p(F, b, y1), p(F, b, y0)); s.quad(DEEP, p(F, b, y0), p(F, a, y0), p(B, a, y0), p(B, b, y0)); s.quad(DEEP, p(B, b, y1), p(B, a, y1), p(F, a, y1), p(F, b, y1));
  for (const r of [a - 0.06, b + 0.06]) crate(s, ROCK, p, F - 0.02, F + 0.06, r - 0.06, r + 0.06, y0, y1 + 0.1, true); crate(s, ROCK, p, F - 0.02, F + 0.08, a - 0.14, b + 0.14, y1, y1 + 0.12, true);
  // The seated figure in the cell.
  const lump = (m, r, y, f, w, h, d) => { const { v, f: tris } = BALLS[1]; for (const t of tris) s.tri(m, ...[...t].reverse().map((i) => p(f + v[i][0] * d, r - v[i][2] * w, y + v[i][1] * h))); };
  lump(CUT, 0, 0.27, 0.9, 0.24, 0.12, 0.16); lump(CUT, 0, 0.47, 0.88, 0.13, 0.17, 0.1); lump(CUT, 0, 0.7, 0.88, 0.085, 0.11, 0.08);
  /** A figure in low relief, from rounded limbs: [from, to, half its thickness], in meters to the left and up. */
  const relief = (r0, y, k, limbs) => limbs.forEach(([[r1, u1], [r2, u2], t]) => {
    // A ball pulled apart into a limb with round ends.
    const { v, f } = BALLS[1], l = hypot(r2 - r1, u2 - u1), [a, b] = [(k * (r2 - r1)) / l, (u2 - u1) / l], at = v.map(([x, up, z]) => { const far = x * a + up * b > 0; return p(F + z * t * 0.8, r0 + k * (far ? r2 : r1) + x * t, y + (far ? u2 : u1) + up * t); });
    for (const q of f) s.tri(FIGURE, ...[...q].reverse().map((i) => at[i]));
  });
  const body = [[[0, 0.72], [0.02, 1.0], 0.12], [[0.02, 1.02], [0.02, 1.12], 0.14], [[0.03, 1.32], [0.03, 1.34], 0.085], [[0.03, 1.42], [0.03, 1.52], 0.06]];
  // On the left Shiva with his bow, one leg raised over the other, and small figures at his feet.
  relief(1.05, 0.12, 1, [...body, [[0.02, 0.68], [0.0, 0.36], 0.075], [[0, 0.36], [0.04, 0.02], 0.055], [[-0.02, 0.68], [-0.24, 0.52], 0.075], [[-0.24, 0.52], [-0.02, 0.3], 0.05], [[0.14, 1.14], [0.3, 0.98], 0.05], [[0.3, 0.98], [0.12, 0.9], 0.04], [[-0.12, 1.14], [-0.3, 1.02], 0.05], [[-0.3, 1.02], [-0.32, 1.3], 0.038], [[0.14, 1.16], [0.34, 1.3], 0.04], [[-0.34, 0.75], [-0.3, 1.55], 0.022], [[0.34, 0.1], [0.34, 0.3], 0.09], [[-0.3, 0.06], [-0.28, 0.24], 0.09]]);
  // On the right Shiva dancing, with Parvati behind him.
  relief(-0.88, 0.12, -1, [...body, [[0.0, 0.68], [-0.2, 0.42], 0.08], [[-0.2, 0.42], [-0.1, 0.03], 0.055], [[0.04, 0.68], [0.26, 0.5], 0.08], [[0.26, 0.5], [0.16, 0.12], 0.055], [[-0.13, 1.14], [-0.28, 0.96], 0.05], [[-0.28, 0.96], [-0.1, 0.84], 0.04], [[0.14, 1.14], [0.3, 1.2], 0.045], [[0.3, 1.2], [0.2, 1.4], 0.035]]);
  relief(-1.4, 0.12, -1, [[[0, 0.7], [0, 0.98], 0.1], [[0, 1.0], [0, 1.1], 0.12], [[0, 1.28], [0, 1.3], 0.08], [[0, 1.36], [0, 1.46], 0.05], [[-0.05, 0.66], [-0.07, 0.03], 0.06], [[0.05, 0.66], [0.1, 0.03], 0.06], [[0.12, 1.08], [0.18, 0.72], 0.04], [[-0.12, 1.08], [-0.2, 0.86], 0.04]]);
  await put("vizhinjam-rock-cut-temple", "Vizhinjam Rock Cut Cave Temple", "n3984414354", AT, s, "Drawn in code by site/scripts/art/kovalam.mjs, from openly licensed photos from several sides, which SOURCES.md lists. The boulder of about 5.5 m by 4 m and 3 m tall, the cell and the reliefs are estimated from them, as no published size was found. The reliefs are simplified. Which way it faces is a guess.");
}

// ---- The seaport ----
/** The quay runs from northwest to southeast. `f` counts along it from its northwest end, and `r` toward the sea. */
const QUAY = [8.37139, 76.99428], BEARING = 140.6;
/** The spot `f` meters along the quay and `r` toward the sea from its edge. */
const onQuay = (f, r) => { const a = (BEARING * PI) / 180; return [QUAY[0] + (f * cos(a) - r * sin(a)) / METERS, QUAY[1] + (f * sin(a) + r * cos(a)) / (METERS * cos((QUAY[0] * PI) / 180))]; };
/** The top of the quay above the sea, just above the yard's ground of 4.5 m. The cranes' waterside rail is 2 m from the edge, and the other 35 m behind it. */
const TOP = 4.6, RAIL = -2;
{
  // The quay's outline is OpenStreetMap way 820930057. Its back reaches 18 m farther, over the slope at the edge of the yard's ground.
  const mid = 417, at = onQuay(mid, -34), p = site(at), s = shape(), c = facing(BEARING, [0, 0], -p.foot), STONE = "stone #aaa69c", block = (m, f0, f1, r0, r1, u0, u1) => crate(s, m, c, f0 - mid, f1 - mid, r0 + 34, r1 + 34, u0, u1);
  block(STONE, 0, 815, -68, 0, -1.5, TOP); block(STONE, 815, 834, -50, 0, -1.5, TOP);
  for (const rail of [RAIL, RAIL - 35]) block("metal #5d5f61", 4, 811, rail - 0.2, rail + 0.2, TOP, TOP + 0.06);
  await put("vizhinjam-port-quay", "Vizhinjam International Seaport", "w1126744103", at, s, "Drawn in code by site/scripts/art/kovalam.mjs. The quay's edge and its two ends are OpenStreetMap's. Its height of 4.6 m above the sea is an estimate, and its walls are plain. The two rails lie 35 m apart, as the cranes' maker gives.", { partly: true });
}
/** A square beam between two spots given in a crane's own directions. */
function strut(s, m, c, a, b, w) {
  const p = c(-a[0], a[1], a[2]), q = c(-b[0], b[1], b[2]), mid = shape(); mid.bar(m, p, q, w);
  // `bar` turns its faces inward, so they are turned back here.
  const t = mid.sets.get(m); for (let i = 0; i < t.length; i += 9) s.tri(m, t.slice(i, i + 3), t.slice(i + 6, i + 9), t.slice(i + 3, i + 6));
}

const BOXES = ["#b5402f", "#c9a23c", "#8a5a3a", "#3f6a94", "#c7c2b4", "#5d7f56", "#7d4038", "#b98f35", "#68727c", "#d0cbbd", "#2f4f78"];
/** Containers in one stack, 12.2 m long along the quay, colored one by one. */
const stack = (s, c, f, r, tiers, roll) => { const start = floor(roll() * BOXES.length); for (let k = 0; k < tiers; k++) crate(s, `metal ${BOXES[(start + floor(roll() * 4) * k) % BOXES.length]}`, c, f, f + 12.1, r, r + 2.4, k * 2.6, k * 2.6 + 2.57); };
{
  // Three fields of stacks behind the quay, as the satellite picture of December 2026 shows them, each with five blocks along the quay.
  const start = { f: 15, r: -78 }, yards = [["vizhinjam-port-yard-north", "Container yard, north", 0], ["vizhinjam-port-yard-middle", "Container yard, middle", 1], ["vizhinjam-port-yard-south", "Container yard, south", 2]], a = (BEARING * PI) / 180, kx = METERS * cos((QUAY[0] * PI) / 180);
  for (const [id, name, k] of yards) {
    const f0 = start.f + k * 272, off = [f0 + 120, start.r - 110], at = [QUAY[0] + (off[0] * cos(a) - off[1] * sin(a)) / METERS, QUAY[1] + (off[0] * sin(a) + off[1] * cos(a)) / kx], p = site(at), s = shape(), plain = shape(), c = facing(BEARING, [0, 0], 4.5 - p.foot), roll = dice(41 + k);
    for (let block = 0; block < 5; block++) {
      const r = 110 - block * 47 - 26;
      for (let bay = 0; bay < 18; bay++) {
        const f = -120 + bay * 13; if (roll() < (k === 2 ? 0.22 : 0.06)) continue;
        const most = 2 + floor(roll() * 4), tiers = Array.from({ length: 9 }, () => max(0, min(5, most - floor(roll() * 2.2))));
        tiers.forEach((n, i) => stack(s, c, f, r + i * 2.6, n, roll));
        for (let i = 0; i < 3; i++) { const n = max(...tiers.slice(i * 3, i * 3 + 3)); if (n) crate(plain, `metal ${BOXES[floor(roll() * BOXES.length)]}`, c, f, f + 12.1, r + i * 7.8, r + i * 7.8 + 7.5, 0, n * 2.6); }
      }
      // Two yard cranes over every block.
      for (const f of [-60 + 40 * roll(), 40 + 50 * roll()]) for (const [t, box] of [[s, crate], [plain, crate]]) { const Y = "paint #d1a63c"; for (const q of [-2.6, 25.4]) for (const g of [-5, 5]) box(t, Y, c, f + g - 0.5, f + g + 0.5, r + q - 0.5, r + q + 0.5, 0, 20); for (const g of [-3, 3]) box(t, Y, c, f + g - 0.6, f + g + 0.6, r - 6, r + 29, 20, 21.8, true); box(t, "paint #e8e6de", c, f - 3, f + 3, r + 8, r + 13, 21.8, 24, true); }
    }
    await put(id, name, "w1126744103", at, s, "Drawn in code by site/scripts/art/kovalam.mjs. Where the blocks of containers lie follows a Sentinel-2 picture of December 2026. Each stack, its height and its color, and the yard cranes are made up in the usual sizes, because containers move every day.", { plain, partly: true });
  }
  // A large container ship at the quay, where the same picture shows one.
  const off = [628, 31], at = [QUAY[0] + (off[0] * cos(a) - off[1] * sin(a)) / METERS, QUAY[1] + (off[0] * sin(a) + off[1] * cos(a)) / kx], p = site(at), s = shape(), plain = shape(), c = facing(BEARING - 180, [0, 0], -p.foot), roll = dice(77), L = 180, W = 25;
  const line = (y, flare) => { const n = 9, side = [[-L, 0.8], [-L + 12, 0.96], [-L + 40, 1], [L - 75, 1], [L - 45, 0.86], [L - 22, 0.55], [L - 7 + flare, 0.2], [L + flare, 0.02]]; return [...side.map(([f, k]) => c(f, k * W, y)), ...side.slice().reverse().map(([f, k]) => c(f, -k * W, y))]; };
  for (const t of [s, plain]) { t.skin("paint #7d2f2a", [line(-1, -4), line(2.4, -3)].map((q) => q.slice().reverse()), { cap: false }); t.skin("paint #2c3a48", [line(2.4, -3), line(17, 3)].map((q) => q.slice().reverse())); crate(t, "paint #e9e7df", c, 62, 76, -22, 22, 17, 52); crate(t, "glass #3c4a55", c, 61.8, 76.3, -22.2, 22.2, 47, 49.4); crate(t, "paint #e9e7df", c, -92, -78, -12, 12, 17, 46); crate(t, "paint #2f5f8f", c, -90, -80, -6, 6, 46, 54); }
  for (let f = -168; f < 138; f += 13.4) {
    if ((f > 47 && f < 78) || (f > -106 && f < -76)) continue;
    const across = f > 105 ? 14 : 18, most = 5 + floor(roll() * 3); for (let i = 0; i < across; i++) { const n = max(2, most - floor(roll() * 1.7)); const top = shape(); stack(top, c, f, (i - across / 2) * 2.55, n, roll); for (const [m, t] of top.sets) { const lifted = t.map((v, j) => (j % 3 === 1 ? v + 17 : v)); s.sets.set(m, (s.sets.get(m) ?? []).concat(lifted)); } }
    for (let i = 0; i < 3; i++) crate(plain, `metal ${BOXES[floor(roll() * BOXES.length)]}`, c, f, f + 12.1, (i / 3 - 0.5) * across * 2.55, ((i + 1) / 3 - 0.5) * across * 2.55, 17, 17 + most * 2.6);
  }
  await put("vizhinjam-port-ship", "Container ship at Vizhinjam", "w820930057", at, s, "Drawn in code by site/scripts/art/kovalam.mjs. A typical large container ship without a name, about 360 m long, where a Sentinel-2 picture of December 2026 shows one at the quay. Its shape, colors and containers are made up. Ships come and go.", { plain, partly: true });
}

// Last, because the seaport takes the name of its cranes and not of its yard.
{
  const names = [["vizhinjam-port-cranes-north", "Vizhinjam International Seaport", "w1126744103", [0, 1, 2, 3]], ["vizhinjam-port-cranes-south", "Quay cranes of Vizhinjam seaport", "w1415461135", [4, 5, 6, 7]]];
  // Where each crane stands along the quay, in meters from its northwest end, from OpenStreetMap ways 1415461131 to 1415461138.
  const spots = [95.5, 139.2, 168.5, 322, 397.1, 440.7, 476.8, 674.2];
  const LEG = "metal #8c9db4", LIMB = "metal #a3b1c4", HOUSE = "paint #e8e6de", RED = "paint #b8453a";
  for (const [id, name, building, list] of names) {
    const mid = list.reduce((t, i) => t + spots[i], 0) / list.length, at = onQuay(mid, -20), p = site(at), s = shape();
    for (const i of list) {
      const tip = p.to(onQuay(spots[i], 92 + RAIL)), c = facing(BEARING + 90, tip, TOP - p.foot), box = (m, f0, f1, r0, r1, u0, u1) => crate(s, m, (f, r, u) => c(-f, -r, u), f0, f1, r0, r1, u0, u1, true);
      // From the tip: the boom over the water, the waterside legs at 92 m, the landside legs 35 m behind them, and the back reach.
      const A = 92, B = 127, E = 150, DECK = 54;
      for (const f of [A, B]) for (const r of [-13, 13]) { box(LEG, f - 0.9, f + 0.9, r - 0.8, r + 0.8, 1.6, DECK + 3); box(LEG, f - 1.2, f + 1.2, r - 1.3, r + 1.3, 0, 1.6); }
      for (const f of [A, B]) { box(LEG, f - 0.8, f + 0.8, -13, 13, 15, 17); box(LEG, f - 0.8, f + 0.8, -13, 13, DECK + 1, DECK + 3); }
      for (const r of [-13, 13]) { box(LEG, A, B, r - 0.6, r + 0.6, 15, 16.8); box(LEG, A, B, r - 0.6, r + 0.6, DECK + 1, DECK + 2.8); strut(s, LEG, c, [A, r, 17], [B, r, DECK + 1], 1.1); }
      for (const r of [-3.4, 3.4]) box(LIMB, 0, E, r - 0.5, r + 0.5, DECK, DECK + 2.6);
      for (let f = 2; f < E; f += 12) box(LIMB, f, f + 0.6, -3.4, 3.4, DECK + 0.4, DECK + 1.6);
      box(RED, 0, 2, -4, 4, DECK, DECK + 2.7);
      // The frame above, with the stays of the boom.
      for (const r of [-6, 6]) { strut(s, LEG, c, [A, r * 2.1, DECK + 3], [A + 3, r * 0.5, 91], 1.2); strut(s, LEG, c, [B, r * 2.1, DECK + 3], [A + 4, r * 0.5, 91], 0.9); }
      box(LEG, A + 2, A + 4.6, -3.6, 3.6, 90, 92);
      for (const r of [-3.2, 3.2]) { strut(s, LIMB, c, [A + 3, r, 91], [36, r, DECK + 2.6], 0.5); strut(s, LIMB, c, [A + 3, r, 91], [66, r, DECK + 2.6], 0.5); strut(s, LIMB, c, [A + 3, r, 91], [E - 6, r, DECK + 2.6], 0.5); }
      // The machine house, the trolley with its cabin, and the spreader.
      box(HOUSE, B - 6, B + 12, -4.5, 4.5, DECK + 2.7, DECK + 8.5); const t = 40 + 14 * (i % 4); box(RED, t, t + 5, -3, 3, DECK - 1.4, DECK); box(HOUSE, t + 5.4, t + 7.6, -1.2, 1.2, DECK - 3.2, DECK - 0.6); const low = 40; for (const r of [-2.6, 2.6]) box("metal #3c4146", t + 2.4, t + 2.6, r, r + 0.12, low, DECK - 1.4); box("paint #d9a52f", t + 1.6, t + 3.4, -6.1, 6.1, low - 0.7, low);
    }
    await put(id, name, building, at, s, "Drawn in code by site/scripts/art/kovalam.mjs, as a typical shape. Where the eight cranes stand along the quay and how far they reach is OpenStreetMap's. The maker, ZPMC, gives 35 m between the rails. The heights of about 54 m under the boom and 92 m in all, the frames and the colors are estimates, as no openly licensed photo was found. The cranes move along the quay in real life.", { open: true, partly: true });
  }
}
