// Draws Marrakech's landmarks: the Koutoubia Mosque with its minaret, and the walls of the old town.
//   node site/scripts/art/marrakech.mjs places/ma/marrakech GITHUB_USERNAME [name]
// With a name, such as koutoubia, it does only that one. Run it after "npm run new", because the walls stand on the map's ground.
// marrakech.json holds the outlines, the line of the walls and where streets cross them, from OpenStreetMap (ODbL). See the notes of each model for what is published and what is estimated.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark, addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { grow, lift, masonry, sides } from "./masonry.mjs";

const [folder, by, only] = process.argv.slice(2);
if (!folder || !by) throw new Error("Give the place's folder and your GitHub username.");
const read = (f) => JSON.parse(readFileSync(f, "utf8")), G = read(new URL("marrakech.json", import.meta.url)), CENTER = read(join(folder, "place.json")).center, { hills } = read(join(folder, "scene.json"));
const { PI, abs, atan2, ceil, cos, hypot, max, min, round, sin } = Math, K = 111320, ground = groundOf(hills);
/** The map's ground at a spot, in meters above its zero. */
const level = ([la, lo]) => ground((lo - CENTER[1]) * K * cos((CENTER[0] * PI) / 180), -(la - CENTER[0]) * K);
/** Meters east and north of a spot. */
const from = ([la, lo]) => ([a, b]) => [(b - lo) * K * cos((la * PI) / 180), (a - la) * K];
const area = (r) => r.reduce((t, a, i) => { const b = r[(i + 1) % r.length]; return t + a[0] * b[1] - a[1] * b[0]; }, 0) / 2;
const plan = (ring, at) => { const p = ring.map(from(at)); return area(p) > 0 ? p : p.reverse(); };
const OSM = { credit: "OpenStreetMap contributors", source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0" };

/** Puts a drawing on the map. A `simple` one is plain enough to need no version for up close. */
async function save(k, o, simple) {
  const out = mkdtempSync(join(tmpdir(), "marrakech-")), file = join(out, "model.glb");
  try {
    writeFileSync(file, k.save());
    const model = await addLandmark(folder, file, { ...OSM, by, ...o, notes: `Drawn in code by site/scripts/art/marrakech.mjs. ${o.notes}` }, console.log);
    if (!simple) return;
    delete model.near;
    saveModel(folder, model);
    const at = join(folder, "scene.json");
    writeFileSync(at, JSON.stringify(addToScene(read(at), model, CENTER)));
    for (const f of ["", "-small"]) rmSync(join(folder, "near", `${model.id}${f}.bin`));
  } finally { rmSync(out, { recursive: true }); }
}

const STONE = "ashlar #bd8f6c", PALE = "stone #cba585", WALL = "concrete #c69373", ROOF = "slate #c7a68c", DARK = "paint #33241c", TEAL = "paint #4f8f92", CREAM = "paint #dfd8c4", GOLD = "gold #d3a044";

/** A flat band around part of an arch: a half ring from radius r0 to r1. */
const hood = (k, m, f, u, y, r0, r1, d, n = 12) => { const at = (r, i) => { const a = (i / n) * PI; return [u + r * cos(a), y + r * sin(a)]; }; k.slab(m, f, [...Array.from({ length: n + 1 }, (_, i) => at(r1, i)), ...Array.from({ length: n + 1 }, (_, i) => at(r0, n - i))], 0, d); };
/** A dark arched window. */
const window = (k, f, u, w, y0, y1, deep = 0.6) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep, arch: true, fill: (h, d) => k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1 - 0.02, d) });
/** Battlements that step in once, along one side. */
const merlons = (k, m, f, y, pitch, wide, high, deep) => { const n = max(2, round(f.long / pitch)); for (let i = 0; i < n; i++) { const u = -f.long / 2 + wide / 2 + ((f.long - wide) * i) / (n - 1); k.block(m, f, u - wide / 2, u + wide / 2, y, y + high * 0.55, -deep, 0); k.block(m, f, u - wide / 4, u + wide / 4, y + high * 0.55, y + high, -deep, 0); } };
/** Tiles: a teal band with a net of pale lines. */
const tiles = (k, f, h, y0, y1, step) => { k.pane(TEAL, f, -h, h, y0, y1, 0.04); for (const y of [y0, (y0 + y1) / 2 - 0.05, y1 - 0.1]) k.pane(CREAM, f, -h, h, y, y + 0.1, 0.06); const n = round((2 * h) / step); for (let i = 0; i <= n; i++) { const u = max(-h, min(h - 0.1, -h + (2 * h * i) / n)); k.pane(CREAM, f, u, u + 0.1, y0, y1, 0.06); } };

const draw = {
  async koutoubia() {
    const at = G.minaret.reduce((t, q) => t.map((v, i) => v + q[i] / G.minaret.length), [0, 0]), k = masonry();
    const box = plan(G.minaret, at), xs = box.map((q) => q[0]), ys = box.map((q) => q[1]), cx = (min(...xs) + max(...xs)) / 2, cy = (min(...ys) + max(...ys)) / 2;
    // The long side of the map's outline gives the direction, and the published 12.81 m the width.
    const far = sides(box).reduce((a, f) => (f.long > a.long ? f : a)), turn = atan2(far.out[1], far.out[0]) + PI / 4;
    const square = (side) => Array.from({ length: 4 }, (_, i) => { const a = turn + (i * PI) / 2, r = side / Math.SQRT2; return [cx + r * cos(a), cy + r * sin(a)]; });
    const shaft = square(12.81), top = square(6.88), DECK = 53.2, SHAFT = 55.68, HIGH = 69.5;
    for (const [i, f] of sides(shaft).entries()) {
      const h = f.long / 2, odd = i % 2, holes = [
        ...(odd ? [-1.5, 1.5].map((u) => window(k, f, u, 1.3, 7.5, 10.6)) : [window(k, f, 0, 1.4, 6.5, 9.6)]),
        ...[-1.3, 1.3].map((u) => window(k, f, u, 1.35, odd ? 20 : 22, odd ? 23.6 : 25.6)),
        ...(odd ? [] : [window(k, f, 0, 0.9, 16, 18.2)]),
        ...[-1.2, 1.2].map((u) => window(k, f, u, 1.3, odd ? 33 : 35, odd ? 36.5 : 38.5)),
        ...[-1.35, 1.35].map((u) => window(k, f, u, 1.5, 43, 46.8)),
      ];
      k.wall(STONE, f, -h, h, -1, DECK, 0, holes);
      // Raised arches around the windows, each side with its own heights as on the tower.
      for (const [y, r] of odd ? [[10, 3.2], [23.2, 3.4], [36.2, 2.9]] : [[9, 2.2], [25.2, 3.7], [38, 2.9]]) { hood(k, PALE, f, 0, y, r, r + 0.45, 0.14); for (const s of [-1, 1]) k.block(PALE, f, s * (r + 0.225) - 0.225, s * (r + 0.225) + 0.225, y - 3.6, y, 0, 0.14); }
      // The top row: interlaced arches inside a frame.
      for (const u of [-4.05, -2.7, -1.35, 0, 1.35, 2.7, 4.05]) hood(k, PALE, f, u, 47, 1.15, 1.45, 0.14, 10);
      for (const [a, b, c, d] of [[-5.7, 5.7, 41.8, 42.1], [-5.7, 5.7, 48.9, 49.2], [-5.7, -5.4, 41.8, 49.2], [5.4, 5.7, 41.8, 49.2]]) k.block(PALE, f, a, b, c, d, 0, 0.14);
      tiles(k, f, h, 50.1, 52.7, 0.85);
      k.block(STONE, f, -h, h, DECK, DECK + 0.9, -0.6, 0);
      merlons(k, STONE, f, DECK + 0.9, 1.9, 1.2, SHAFT - DECK - 0.9, 0.6);
    }
    k.lid(PALE, shaft, DECK);
    for (const f of sides(top)) {
      const h = f.long / 2;
      k.wall(STONE, f, -h, h, DECK, 67.9, 0, [-1.15, 1.15].map((u) => window(k, f, u, 1.25, 57, 60.4)));
      for (const u of [-1.15, 1.15]) hood(k, PALE, f, u, 59.75, 0.75, 1.05, 0.12, 10);
      // A net of lozenges above the windows.
      for (let y = 62; y < 65.6; y += 0.9) for (let u = -2.25 + (round(y / 0.9) % 2) * 0.45; u <= 2.3; u += 0.9) k.slab(PALE, f, [[u, y], [u + 0.36, y + 0.42], [u, y + 0.84], [u - 0.36, y + 0.42]], 0, 0.1);
      tiles(k, f, h, 66.4, 67.6, 0.7);
      merlons(k, STONE, f, 67.9, 1.4, 0.9, HIGH - 67.9, 0.45);
    }
    k.lid(PALE, top, 67.9);
    // The ribbed dome, and the finial with three balls, the largest 2 m wide.
    k.turned(PALE, cx, cy, [[2.75, 67.9], [2.75, 68.9], [2.6, 69.8], [2.1, 70.7], [1.2, 71.4], [0.3, 71.7]], 24);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, R = [[2.8, 68.9], [2.65, 69.85], [2.15, 70.75], [1.2, 71.5]]; for (let j = 0; j < 3; j++) k.s.bar(STONE, [cx + R[j][0] * cos(a), R[j][1], -(cy + R[j][0] * sin(a))], [cx + R[j + 1][0] * cos(a), R[j + 1][1], -(cy + R[j + 1][0] * sin(a))], 0.24); }
    const ball = (y, r) => Array.from({ length: 9 }, (_, i) => { const a = -PI / 2 + (i / 8) * PI; return [max(0.1, r * cos(a)), y + r * sin(a)]; });
    k.turned(GOLD, cx, cy, [[0.12, 71.5], ...ball(72.6, 1), ...ball(74.3, 0.68), ...ball(75.5, 0.45), [0.08, 76.2], [0.02, 77]], 16);
    // The prayer hall: the roof of each nave, as mapped, around the courtyard.
    for (const { ring, top: t, rise } of G.mosque) {
      const all = plan(ring, at), bends = all.filter((q, i) => { const a = all.at(i - 1), b = all[(i + 1) % all.length], u = [q[0] - a[0], q[1] - a[1]], v = [b[0] - q[0], b[1] - q[1]]; return abs(u[0] * v[1] - u[1] * v[0]) > 0.3 * hypot(...u) * hypot(...v); }), eaves = t - rise;
      for (const f of sides(all)) k.pane(WALL, f, -f.long / 2, f.long / 2, -1, eaves, 0);
      if (!rise || bends.length !== 4) { k.lid(ROOF, all, eaves); continue; }
      // Four slopes that meet in a ridge along the longer way.
      const l = (i) => hypot(bends[(i + 1) % 4][0] - bends[i][0], bends[(i + 1) % 4][1] - bends[i][1]), q = l(0) >= l(1) ? bends : [...bends.slice(1), bends[0]], half = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const m0 = half(q[3], q[0]), m1 = half(q[1], q[2]), long = hypot(m1[0] - m0[0], m1[1] - m0[1]), wide = hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]), e = min(0.5, wide / 2 / long), at2 = (s) => [m0[0] + (m1[0] - m0[0]) * s, m0[1] + (m1[1] - m0[1]) * s];
      const [A, B, C, D] = lift(q, eaves), [R0, R1] = lift([at2(e), at2(1 - e)], t);
      k.s.quad(ROOF, A, B, R1, R0); k.s.quad(ROOF, C, D, R0, R1); k.s.tri(ROOF, B, C, R1); k.s.tri(ROOF, D, A, R0);
    }
    await save(k, { id: "koutoubia-mosque", name: "Koutoubia Mosque", building: "r12255861", at, notes: "The tower's 77 m, its shaft of 55.68 by 12.81 m, the upper shaft of 6.88 m up to 69.5 m and the 2 m ball are from https://en.wikipedia.org/wiki/Kutubiyya_Mosque. The outline and the roofs of the naves are from OpenStreetMap. The windows, arches, tile bands, battlements and colors are estimated from openly licensed photos on Wikimedia Commons, and simpler than the real ones." });
  },
};

/** Which lines on the map make up each stretch of the walls. */
const WALLS = {
  "medina-walls-northwest": ["Medina walls, northwest side", ["w33627805", "w1092334572"]],
  "medina-walls-east": ["Medina walls, east side", ["w1447726142", "w33691120"]],
  "medina-walls-west": ["Medina walls, west side", ["w126306377", "w114420194", "w33627804", "w33627803", "w126306376", "w126306408"]],
  "medina-walls-southwest": ["Medina walls, southwest side", ["w126306373"]],
  "kasbah-walls": ["Kasbah walls", ["w33127685", "w33179966", "w243219983"]],
  "mechouar-walls": ["Mechouar walls", ["w1447124281", "w243220825", "w243220828", "w1447124284", "w1092016204", "w1447124282", "w1349741315", "w1503474660", "w1317819339"]],
  "agdal-walls": ["Agdal walls", ["w1092016206", "w1447124274", "w253094449", "w243219984"]],
};
/** Cuts lines into pieces that each stay near their own middle, because one model reaches at most 500 m from its spot. */
function pieces(lines) {
  const out = [], boxOf = (q) => [0, 1].map((j) => [min(...q.map((v) => v[j])), max(...q.map((v) => v[j]))]), heart = (q) => boxOf(q).map(([a, b]) => (a + b) / 2);
  for (const { id, line, gaps } of lines) for (let i = 0; i + 1 < line.length; i++) {
    const ends = [line[i], line[i + 1]], last = out.at(-1), all = [...(last?.ends ?? []), ...ends], to = from(heart(all));
    const seg = { id, ends, cuts: gaps.filter((g) => g[0] === i) };
    if (last && all.every((q) => hypot(...to(q)) < 440)) { last.ends = all; last.list.push(seg); } else out.push({ ends, list: [seg] });
  }
  return out.map(({ ends, list }) => ({ at: heart(ends), list }));
}
for (const [stretch, [title, ids]] of Object.entries(WALLS)) draw[stretch] = async () => { for (const [part, { at, list }] of pieces(ids.map((id) => G.walls.find((w) => w.id === id))).entries()) {
  const id = `${stretch}-${part + 1}`, name = title, k = masonry(), { s } = k, ZERO = level(at), to = from(at), HIGH = 7, THICK = 1.8, SOLID = "concrete #c08866", CAP = "concrete #cb9a7b";
  for (const { ends: [A, B], cuts: crossed } of list) {
    const [a, b] = [to(A), to(B)], L = hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.5) continue;
    const d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], o = [d[1], -d[0]], foot = (u) => level([A[0] + ((B[0] - A[0]) * u) / L, A[1] + ((B[1] - A[1]) * u) / L]) - ZERO, P = (u, e, y) => [a[0] + d[0] * u + o[0] * e, y, -(a[1] + d[1] * u + o[1] * e)];
    /** A block along the wall from u0 to u1 whose foot and top follow the ground. */
    const block = (m, u0, u1, e0, e1, low, high, cap = m) => {
      const [y0, y1] = [foot(max(0, min(L, u0))), foot(max(0, min(L, u1)))], q = [[u0, e1, y0], [u1, e1, y1], [u1, e0, y1], [u0, e0, y0]], down = q.map(([u, e, y]) => P(u, e, y + low)), up = q.map(([u, e, y]) => P(u, e, y + high));
      for (let j = 0; j < 4; j++) { const n = (j + 1) % 4; s.quad(m, down[j], down[n], up[n], up[j]); }
      s.quad(cap, ...up);
      if (low > 0) s.quad(m, ...[...down].reverse());
    };
    // Streets pass through. A wide one breaks the wall, and a lane goes under it.
    const cuts = crossed.map(([, t, w]) => [t * L - w, t * L + w, w]).sort((x, y) => x[0] - y[0]).reduce((l, c) => { const p = l.at(-1); if (p && c[0] <= p[1] + 1) { p[1] = max(p[1], c[1]); p[2] = max(p[2], c[2]); } else l.push([...c]); return l; }, []);
    const open = (u, r = 0) => cuts.some((c) => u > c[0] - r && u < c[1] + r), run = (u0, u1, low) => { const n = max(1, ceil((u1 - u0) / 24)); for (let j = 0; j < n; j++) block(SOLID, u0 + ((u1 - u0) * j) / n, u0 + ((u1 - u0) * (j + 1)) / n, -THICK / 2, THICK / 2, low, HIGH, CAP); };
    let u = -THICK / 2;
    for (const [c0, c1, w] of cuts) { if (c0 > u + 0.3) run(u, c0, -1.5); if (w <= 3.6 && c1 - c0 < 9 && c0 > 0 && c1 < L) run(c0, c1, 4.8); u = max(u, c1); }
    if (u < L) run(u, L + THICK / 2, -1.5);
    // Square towers where the map draws a plain line. Elsewhere its line already goes around them.
    if (L > 38) { const n = round(L / 28); for (let j = 0; j < n; j++) { const c = (L * (j + 0.5)) / n; if (!open(c, 5)) { block(SOLID, c - 4, c + 4, -2.6, 2.6, -1.5, HIGH + 1.4, CAP); for (const v of [-3.3, 0, 3.3]) for (const e of [-2.1, 2.1]) block(SOLID, c + v - 0.6, c + v + 0.6, e - 0.4, e + 0.4, HIGH + 1.4, HIGH + 2.3); } } }
  }
  await save(k, { id, name, building: list[0].id, partly: true, at, hollow: true, notes: "The line of the walls is from OpenStreetMap. Their height of 7 m, between the 6 and 8 m that https://en.wikipedia.org/wiki/Walls_of_Marrakesh gives, their thickness and a tower every 28 m are typical, not measured. The colors, the plain top of the wall and the battlements on its towers are estimated from openly licensed photos on Wikimedia Commons, where some stretches differ. Openings are where streets cross the line on the map, and the gates have no shape of their own." }, true);
} };
for (const [name, go] of Object.entries(draw)) if (!only || only === name) await go();
