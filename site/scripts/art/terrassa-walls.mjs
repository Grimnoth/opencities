// The walls and beds of Terrassa's two rieras, open channels that are dry most of the year, and the walls and tunnel mouths of its railways, which lie in a trench.
//   BY=your-github-username node site/scripts/art/terrassa-walls.mjs .cache/cataluna.osm.pbf
// The file is the map that `npm run new` read. Run it once after each `npm run new`. It draws the ground beside the walls with a height every 2 m, lays the walls and beds on it as models, and then lays the tracks again.
// Lines are from OpenStreetMap (ODbL). Where a wall stands and how high it is come from the laser scan, and the colors of the bed from the aerial photo of 2025, both by the Institut Cartogràfic i Geològic de Catalunya (CC BY 4.0).
import { existsSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import terrassa from "../../../packages/opencities/src/builder/cities/es-terrassa.mjs";
import { ASKED, addTrains } from "../../../packages/opencities/src/builder/trains.mjs";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { getBytes } from "../../../packages/opencities/src/builder/net.mjs";

const sharp = createRequire(new URL("../../../packages/opencities/package.json", import.meta.url))("sharp");
const BY = process.env.BY, { min, max, abs, hypot, round, floor, ceil } = Math;
const EXTRACT = process.argv[2];
if (!BY || !EXTRACT) { console.error("Set BY to your GitHub username, and name the downloaded map"); process.exit(1); }
const FOLDER = new URL("../../../places/es/terrassa/", import.meta.url).pathname, json = (f) => JSON.parse(readFileSync(FOLDER + f, "utf8"));
const place = json("place.json"); let scene = json("scene.json");
const N = 16, STEP = 12, WALL = 1.5, WIDEST = 38, PIECE = 56, CAP = 6.5, BEHIND = 3, CONCRETE = "#b3aea3", COPING = "#b5b0a4", PAVING = "#a19c91", ROAD = "#636467", DARK = "#1d1c1b", BLOCKS = "#d3cab4", STONES = "#7b7063", LID = 11, SHADE = 0.74;
if (!scene.hills.fine) throw new Error("Build the map first, so the rieras are cut into its ground.");
if (scene.hills.fine.across === N) throw new Error("The walls are drawn already. Run `npm run new` first, so the ground isn't changed twice.");
const C = place.center, KY = 111320, KX = KY * Math.cos((C[0] * Math.PI) / 180), { half, across, low } = scene.hills;
const dy = (half + 60) / KY, dx = (half + 60) / KX, bed = await terrassa.ground([C[0] - dy, C[1] - dx, C[0] + dy, C[1] + dx]), laser = (x, y) => bed(C[0] + y / KY, C[1] + x / KX) ?? low;
const data = (f) => JSON.parse(readFileSync(new URL(`../../../packages/opencities/src/builder/cities/data/${f}.json`, import.meta.url), "utf8")), flat = (l) => l.map(([lat, lon]) => [(lon - C[1]) * KX, (lat - C[0]) * KY]);
const LINES = [...data("es-terrassa-rieras").map((l, n) => ({ line: flat(l), ...(n === 1 ? { slug: "riera-arenes", name: "Riera de les Arenes", id: "w167064179" } : { slug: "riera-palau", name: "Riera del Palau", id: "w28481918" }) })),
  ...data("es-terrassa-railways").map((q) => ({ line: atMouths(flat(q.line), q.mouths), mouths: q.mouths, rail: true, ...(/^FGC/.test(q.name) ? { slug: "railway-fgc", name: "FGC Metro del Vallès", id: "w97088794" } : { slug: "railway-manresa", name: "FFCC Barcelona - Lleida per Manresa", id: "w27486836" }) }))];
/** Moves each end at a tunnel to where the laser sees the ground jump up, because the map is a few meters off. */
function atMouths(line, mouths) {
  const one = (l) => { const [a, b] = l, long = hypot(b[0] - a[0], b[1] - a[1]), u = [(a[0] - b[0]) / long, (a[1] - b[1]) / long], z = (s) => laser(a[0] + u[0] * s, a[1] + u[1] * s), low = z(-15); let s = -12; while (s < 25 && z(s) < low + 2.5) s++; if (s >= 25) return l; const end = [a[0] + u[0] * (s - 0.5), a[1] + u[1] * (s - 0.5)]; return [end, ...l.slice(1).filter((q) => hypot(q[0] - end[0], q[1] - end[1]) > 6)]; };
  if (mouths[0]) line = one(line); if (mouths[1]) line = one([...line].reverse()).reverse(); return line;
}
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1], mix = (a, b, t) => a + (b - a) * t;

/** Cross-sections every 12 m. Each side has how far its edge is from the line, the heights at its foot and top, and whether it is a wall. */
function sectionsOf({ line, rail }) {
  const far = [0]; for (let i = 1; i < line.length; i++) far.push(far[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const at = (s) => { const d = max(0, min(far.at(-1), s)); let i = 1; while (i < far.length - 1 && far[i] < d) i++; const t = (d - far[i - 1]) / (far[i] - far[i - 1] || 1); return [mix(line[i - 1][0], line[i][0], t), mix(line[i - 1][1], line[i][1], t)]; };
  const n = max(2, round(far.at(-1) / STEP)), raw = Array.from({ length: n + 1 }, (_, i) => {
    const s = (i / n) * far.at(-1), p = at(s), a = at(s - 18), b = at(s + 18), long = hypot(b[0] - a[0], b[1] - a[1]) || 1, out = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
    const side = (way) => {
      const cut = Array.from({ length: WIDEST + 6 }, (_, k) => laser(p[0] + out[0] * way * k, p[1] + out[1] * way * k)), FAR = rail ? 20 : WIDEST; const lowest = min(...cut.slice(0, 9)), climb = (j) => cut[j + 2] - cut[j];
      // The first wall from the middle is the riera's. A higher one may stand across the street.
      let k = rail ? 2 : 1; while (k < FAR && climb(k) < WALL) k++; while (k < FAR && climb(k + 1) > climb(k)) k++;
      // A bank without a wall ends where the ground stops climbing.
      let edge = 3; while (edge < FAR && !(cut[edge] > lowest + 1.5 && cut[min(edge + 4, FAR + 5)] - cut[edge] < 0.5)) edge++;
      if (!rail && edge + 3 < k) k = FAR;
      // Beside the tracks a street can run on a step of its own, so the wall of a trench is the one that reaches the streets above.
      if (rail) { const top = max(...cut.slice(0, 20)) - lowest; if (top > 3) { k = 2; while (k < FAR && !(climb(k) >= WALL && max(cut[k + 2], cut[k + 3], cut[k + 4]) - lowest >= 0.65 * top)) k++; while (k < FAR && climb(k + 1) > climb(k)) k++; } }
      const best = k < FAR ? climb(k) : 0;
      return { rise: best, k: k + 1, foot: rail ? min(cut[k - 1], cut[max(0, k - 2)], cut[k]) : cut[k - 1], bottom: min(...cut.slice(0, k + 1)), top: max(cut[k + 2], cut[k + 3], cut[k + 4]), edge };
    };
    return { p, out, sides: [side(-1), side(1)] };
  });
  // One odd reading, such as a stair or a pipe, doesn't bend a wall.
  return raw.map((s, i) => ({ ...s, sides: [0, 1].map((w) => {
    const near = raw.slice(max(0, i - 2), i + 3).map((q) => q.sides[w]), of = (key) => middle(near.map((q) => q[key])), wall = near.filter((q) => q.rise >= WALL && q.top - q.foot >= WALL).length * 2 > near.length, walls = wall ? near.filter((q) => q.rise >= WALL) : near;
    return { bottom: of("bottom"), ...(wall ? { wall, k: middle(walls.map((q) => q.k)), foot: middle(walls.map((q) => q.foot)), top: middle(walls.map((q) => q.top)) } : { wall, k: of("edge"), foot: of("foot"), top: of("top") }) };
  }) }));
}
/** The bed is drawn from the first wall to the last, except where there is none for more than 600 m, out in the country, or past the map's edge. */
const rieras = LINES.map((about) => {
  const all = sectionsOf(about), walled = all.flatMap((s, i) => (s.sides[0].wall || s.sides[1].wall ? [i] : []));
  if (about.mouths) all.forEach((s, i) => { s.mouth = (i === 0 && about.mouths[0]) || (i === all.length - 1 && about.mouths[1]) ? (i ? 1 : -1) : 0; });
  return all.map((s, i) => { const before = walled.findLast((k) => k <= i), after = walled.find((k) => k >= i); return { ...s, rail: about.rail, on: before !== undefined && after !== undefined && after - before <= 50 && max(abs(s.p[0]), abs(s.p[1])) < place.reach - 40 }; });
});

// The ground: the bed reaches 3 m behind each wall. Heights 2 m apart are up to 2.8 m from the next one, so with less, a slope sticks out in front here and there. The model covers that strip.
const CELL = 60, grid = new Map(), key = (x, y) => `${floor(x / CELL)},${floor(y / CELL)}`;
rieras.forEach((r) => r.forEach((s, i) => { if (r[i + 1] && s.on && r[i + 1].on) { const k = key(...s.p); grid.set(k, [...(grid.get(k) ?? []), [s, r[i + 1]]]); } }));
/** The Passeig del Vint-i-dos de Juliol passes under the Plaça de la Dona beside the tracks, in a tunnel of its own on each side: the ends of OpenStreetMap's ways 28183866 and 28183869. */
const CARS = flat([[41.5686671, 2.0265017], [41.5688447, 2.0264796]]);
/** How high the street lies over the mouth of a tunnel. */
const roofOf = (s) => s.roof ??= (() => { const u = [s.out[1] * s.mouth, -s.out[0] * s.mouth]; return middle([5, 6, 7, 8].flatMap((d) => [-3, 0, 3].map((k) => laser(s.p[0] + u[0] * d + s.out[0] * k, s.p[1] + u[1] * d + s.out[1] * k)))); })();
let inside = BEHIND, level = 5.5;
function shaped(x, y) {
  let best = null; const c = floor(x / CELL), d = floor(y / CELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, b] of grid.get(`${c + i},${d + j}`) ?? []) {
    const ex = b.p[0] - a.p[0], ey = b.p[1] - a.p[1], free = ((x - a.p[0]) * ex + (y - a.p[1]) * ey) / (ex * ex + ey * ey), t = max(0, min(1, free)), past = max(-free, free - 1) * hypot(ex, ey), qx = x - a.p[0] - ex * t, qy = y - a.p[1] - ey * t, away = hypot(qx, qy);
    if (!best || away < best.away) best = { away, past: (free < 0 && a.mouth) || (free > 1 && b.mouth) ? past : 0, a, b, t, w: qx * mix(a.out[0], b.out[0], t) + qy * mix(a.out[1], b.out[1], t) > 0 ? 1 : 0 };
  }
  const z = laser(x, y); if (!best) return z;
  const [a, b] = [best.a.sides[best.w], best.b.sides[best.w]], k = mix(a.k, b.k, best.t), foot = mix(a.foot, b.foot, best.t), top = mix(a.top, b.top, best.t);
  // Behind the front of a tunnel the street goes on. The ground stays low for as far as behind any wall, and the model covers that.
  if (best.past > 0) { const flat = hypot(best.away ** 2 - best.past ** 2 > 0 ? Math.sqrt(best.away ** 2 - best.past ** 2) : 0), roof = roofOf(best.a.mouth ? best.a : best.b); return best.past < inside && flat < k + BEHIND ? min(z, flat < level ? mix(a.bottom, b.bottom, best.t) : foot) : best.past < max(LID, inside) && flat < k + CAP ? min(z, roof) - 0.15 : z; }
  // Beside a front the ground is level under both tracks, also where the map draws one on the step of the street next to it.
  if (best.a.rail && (best.a.mouth || best.b.mouth) && best.away < level) return min(z, mix(a.bottom, b.bottom, best.t) + 0.2);
  if (best.a.rail) { if (!a.wall && !b.wall) return z; if (best.away < k + BEHIND) return min(z, foot); return best.away < k + CAP ? min(z, top) - 0.15 : z; }
  if (!a.wall && !b.wall) return best.away < k - 1 ? z - 0.5 : z;
  if (best.away < k + BEHIND) return min(z, foot) - 0.3;
  return best.away < k + CAP ? min(z, top) - 0.15 : z;
}
const plain = scene.hills;
/** The ground with a height every 2 m, dug out for `deep` meters behind the front of each tunnel. */
function dug(deep) {
  inside = deep; level = deep > BEHIND ? 9 : 5.5;
  const cell = (2 * half) / (across - 1), up = [], { squares } = plain.fine; let sum = 0; for (const s of plain.steps) up.push((sum += s) / 10 + low);
  const chosen = []; let k = 0; for (const s of squares) chosen.push((k += s));
  const z = (c, r, i, j) => max(low, shaped((c + i / N) * cell - half, half - (r + j / N) * cell));
  for (const q of new Set(chosen.flatMap((k) => [k, k + 1, k + across, k + across + 1]))) up[q] = z(q % across, floor(q / across), 0, 0);
  const change = (list) => { let last = 0; return list.map((v) => { const n = round((v - low) * 10), s = n - last; last = n; return s; }); };
  return { ...plain, steps: change(up), fine: { across: N, squares, steps: change(chosen.flatMap((k) => Array.from({ length: N * N }, (_, n) => z(k % across, floor(k / across), n % N, floor(n / N))))) } };
}
scene.hills = dug(BEHIND);

// Streets on bridges, so a wall's top doesn't stick through them.
const decks = scene.decks.flatMap(([w, ...f]) => Array.from({ length: f.length / 3 - 1 }, (_, i) => [f[i * 3] / 2, f[i * 3 + 1] / 2, f[i * 3 + 3] / 2, f[i * 3 + 4] / 2, w / 2]));
const under = ([x, y]) => decks.some(([a, b, c, d, r]) => { const t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); return hypot(a + (c - a) * t - x, b + (d - b) * t - y) < r + 1.5; });

const streets = scene.roads.flatMap(([w, ...f]) => (w < 5 ? [] : Array.from({ length: f.length / 2 - 1 }, (_, i) => [f[i * 2] / 2, f[i * 2 + 1] / 2, f[i * 2 + 2] / 2, f[i * 2 + 3] / 2, w / 2])));
const paved = ([x, y]) => (streets.some(([a, b, c, d, r]) => { const t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); return hypot(a + (c - a) * t - x, b + (d - b) * t - y) < r; }) ? ROAD : PAVING);
/** The aerial photo around some spots, half a meter in a pixel. */
async function photo(points) {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), w = min(...xs) - 5, s = min(...ys) - 5, W = ceil((max(...xs) + 5 - w) * 2), H = ceil((max(...ys) + 5 - s) * 2);
  const u = `https://geoserveis.icgc.cat/servei/catalunya/orto-territorial/wms?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.1.1", REQUEST: "GetMap", LAYERS: "ortofoto_25cm_color_2025", STYLES: "", SRS: "EPSG:4326", BBOX: [C[1] + w / KX, C[0] + s / KY, C[1] + (w + W / 2) / KX, C[0] + (s + H / 2) / KY].join(), WIDTH: W, HEIGHT: H, FORMAT: "image/png" })}`;
  const { data, info } = await sharp(await getBytes(u, { timeout: 90_000 })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return (x, y) => { const c = max(0, min(info.width - 1, floor((x - w) * 2))), r = max(0, min(info.height - 1, floor((s + H / 2 - y) * 2))), i = (r * info.width + c) * 3; return [data[i], data[i + 1], data[i + 2]]; };
}
const pieces = [];
rieras.forEach((r, n) => { let run = []; const end = () => { for (let i = 0; i + 1 < run.length; i += PIECE) pieces.push({ n, run: run.slice(i, i + PIECE + 1) }); run = []; }; for (const s of r) if (s.on) run.push(s); else end(); end(); });
for (const f of readdirSync(`${FOLDER}models`)) if (/^(riera|railway)-/.test(f)) unlinkSync(`${FOLDER}models/${f}`);
scene.models = scene.models.filter((m) => !/^(riera|railway)-/.test(m.name));
const height = groundFrom(scene.hills), hex = (c) => `#${c.map((v) => round(v).toString(16).padStart(2, "0")).join("")}`, count = {};
let made = 0, walls = 0;
const drawn = await Promise.all(pieces.map(async ({ n, run }) => {
  const at = (s, k) => [s.p[0] + s.out[0] * k, s.p[1] + s.out[1] * k], see = await photo(run.flatMap((s) => [at(s, -s.sides[0].k - 6), at(s, s.sides[1].k + 6)])), rail = LINES[n].rail, quads = [];
  const put = (color, pts, toward) => quads.push({ color, pts, toward });
  for (let i = 0; i + 1 < run.length; i++) {
    const [a, b] = [run[i], run[i + 1]], wide = a.sides[0].k + a.sides[1].k, m = max(3, round(wide / 3)), edge = (s, j) => mix(-s.sides[0].k, s.sides[1].k, j / m);
    // The bed lies a little over the drawn ground.
    const level = (s, j) => { const w = j * 2 < m ? 0 : 1, q = s.sides[w], z = middle([-2, 0, 2].map((o) => laser(...at(s, edge(s, j) + o)))); return q.wall ? min(z, q.foot + (j === 0 || j === m ? 0 : 0.6)) : z + 0.15; };
    // Tracks bring their own stones.
    if (!rail) for (let j = 0; j < m; j++) {
      const c = [[], [], []]; for (let u = -1.5; u < 2.5; u += 0.2) for (let v = -0.1; v < 1.2; v += 0.2) see(mix(at(a, edge(a, j + v))[0], at(b, edge(b, j + v))[0], u), mix(at(a, edge(a, j + v))[1], at(b, edge(b, j + v))[1], u)).forEach((p, k) => c[k].push(p));
      put(c.map((l) => middle(l) * SHADE), [[a, j], [b, j], [b, j + 1], [a, j + 1]].map(([s, q]) => [...at(s, edge(s, q)), level(s, q)]), [0, 0, 1]);
    }
    for (const [w, way] of [[0, -1], [1, 1]]) {
      const [p, q] = [a.sides[w], b.sides[w]]; if (!p.wall || !q.wall) continue;
      walls += STEP;
      const bridge = [a, b].some((s) => [0, 2, 4].some((o) => under(at(s, way * (s.sides[w].k + o))))) || under(at(a, way * p.k).map((v, k) => (v + at(b, way * q.k)[k]) / 2)), drop = bridge ? -0.6 : 0, lip = bridge ? 0 : 0.3;
      const outer = (s) => max(s.sides[w].top - 0.6, min(s.sides[w].top + 0.6, laser(...at(s, way * (s.sides[w].k + CAP))))) + 0.04, pt = (s, o, z) => [...at(s, way * (s.sides[w].k + o)), z], inward = [-way * a.out[0], -way * a.out[1], 0], tops = [p.top + drop, q.top + drop];
      put(CONCRETE, [pt(a, 0, p.foot - 1), pt(b, 0, q.foot - 1), pt(b, 0, tops[1]), pt(a, 0, tops[0])], inward);
      if (lip) { put(rail ? BLOCKS : COPING, [pt(a, 0, tops[0]), pt(b, 0, tops[1]), pt(b, 0, tops[1] + lip), pt(a, 0, tops[0] + lip)], inward); put(rail ? BLOCKS : COPING, [pt(a, 0, tops[0] + lip), pt(b, 0, tops[1] + lip), pt(b, 0.5, tops[1] + lip), pt(a, 0.5, tops[0] + lip)], [0, 0, 1]); put(rail ? BLOCKS : COPING, [pt(a, 0.5, tops[0]), pt(b, 0.5, tops[1]), pt(b, 0.5, tops[1] + lip), pt(a, 0.5, tops[0] + lip)], inward.map((v) => -v)); }
      const first = lip ? 0.5 : 0, ends = [bridge ? tops[0] : outer(a), bridge ? tops[1] : outer(b)], strip = (o) => (o - first) / (CAP - first);
      for (const [o, e] of [[first, 2], [2, 4], [4, CAP]]) put(bridge ? PAVING : paved(at(a, way * (p.k + (o + e) / 2)).map((v, k) => (v + at(b, way * (q.k + (o + e) / 2))[k]) / 2)), [pt(a, o, mix(tops[0] + 0.05, ends[0], strip(o))), pt(b, o, mix(tops[1] + 0.05, ends[1], strip(o))), pt(b, e, mix(tops[1] + 0.05, ends[1], strip(e))), pt(a, e, mix(tops[0] + 0.05, ends[0], strip(e)))], [0, 0, 1]);
    }
  }
  for (const s of run) if (s.mouth) {
    // The front of a tunnel: a wall with a dark opening for the trains, and the street on top.
    const along = [s.out[1] * s.mouth, -s.out[0] * s.mouth], L = -s.sides[0].k - 0.3, R = s.sides[1].k + 0.3, foot = min(s.sides[0].bottom, s.sides[1].bottom), roof = roofOf(s), open = min(foot + 5.6, roof - 0.7), back = [-along[0], -along[1], 0];
    const pt = (k, d, z) => [s.p[0] + s.out[0] * k + along[0] * d, s.p[1] + s.out[1] * k + along[1] * d, z], front = (c, k0, k1, z0, z1, d = 0) => put(c, [pt(k0, d, z0), pt(k1, d, z0), pt(k1, d, z1), pt(k0, d, z1)], back);
    const l = max(L + 0.6, -4.6), r = min(R - 0.6, 4.6), holes = [[l, r]];
    for (const q of CARS) { const dx = q[0] - s.p[0], dy = q[1] - s.p[1], k = dx * s.out[0] + dy * s.out[1]; if (hypot(dx, dy) > 25) continue; const hole = k < 0 ? [max(L + 0.6, k - 3.2), min(l - 0.6, k + 3.2)] : [max(r + 0.6, k - 3.2), min(R - 0.6, k + 3.2)]; console.log(`A street beside the tracks at ${k.toFixed(1)} m, walls at ${L.toFixed(1)} and ${R.toFixed(1)}`); if (hole[1] - hole[0] > 2.5) holes.push(hole); }
    holes.sort((a, b) => a[0] - b[0]); let from = L;
    for (const [l, r] of holes) {
      // A street beside the tracks lies higher than they do, so its mouth does too.
      const cars = l > 0 || r < 0, floor = cars ? middle([-2, -4, -6].map((d) => laser(...pt((l + r) / 2, d, 0)))) : foot, up = cars ? min(floor + 4.8, roof - 0.5) : open;
      if (cars) console.log(`  its street is ${(floor - foot).toFixed(1)} m over the tracks, and the roof ${(roof - foot).toFixed(1)} m`);
      front(CONCRETE, from, l, foot - 1, roof); front(CONCRETE, l, r, up, roof); front(DARK, l, r, foot - 1, up, 0.4); from = r;
      for (const [k, w] of [[l, 1], [r, -1]]) put(DARK, [pt(k, 0, foot - 1), pt(k, 0.4, foot - 1), pt(k, 0.4, up), pt(k, 0, up)], [s.out[0] * w, s.out[1] * w, 0]);
    }
    front(CONCRETE, from, R, foot - 1, roof);
    put(STONES, [pt(l, 0, foot + 0.06), pt(r, 0, foot + 0.06), pt(r, 0.4, foot + 0.06), pt(l, 0.4, foot + 0.06)], [0, 0, 1]);
    front(BLOCKS, L, R, roof, roof + 0.3); put(BLOCKS, [pt(L, 0, roof + 0.3), pt(R, 0, roof + 0.3), pt(R, 0.5, roof + 0.3), pt(L, 0.5, roof + 0.3)], [0, 0, 1]); put(BLOCKS, [pt(L, 0.5, roof), pt(R, 0.5, roof), pt(R, 0.5, roof + 0.3), pt(L, 0.5, roof + 0.3)], along.concat(0));
    const n = ceil((R - L + 2 * CAP) / 2), // Away from the front the lid comes down to the street, so that it doesn't end in a step.
      over = (k, d) => { const down = d < 1 ? 0 : (d - 1) / (LID - 1); return max(roof - 0.5 * min(1, d) - 5 * down, min(roof + 0.5 * min(1, d), d < 1 ? roof : max(laser(...pt(k, d, 0)), laser(...pt(k, LID, 0)) - 0.2))) + 0.05; };
    for (let i = 0; i < n; i++) for (let d = 0.5; d < LID; d += 1.5) { const [a, b] = [i, i + 1].map((q) => mix(L - CAP, R + CAP, q / n)), e = min(LID, d + 1.5); put(paved(pt((a + b) / 2, (d + e) / 2, 0)), [pt(a, d, over(a, d)), pt(b, d, over(b, d)), pt(b, e, over(b, e)), pt(a, e, over(a, e))], [0, 0, 1]); }
  }
  return { n, run, quads };
}));
// Sixteen colors are enough for all the beds, and keep the files small.
const seen = drawn.flatMap((d) => d.quads).filter((q) => Array.isArray(q.color)); let tones = Array.from({ length: 16 }, (_, i) => [...seen].sort((a, b) => a.color[0] + a.color[1] + a.color[2] - b.color[0] - b.color[1] - b.color[2])[floor(((i + 0.5) / 16) * seen.length)].color);
const nearest = (c) => tones.reduce((best, t, i) => { const d = (t[0] - c[0]) ** 2 + (t[1] - c[1]) ** 2 + (t[2] - c[2]) ** 2; return d < best[1] ? [i, d] : best; }, [0, Infinity])[0];
for (let turn = 0; turn < 12; turn++) { const own = tones.map(() => []); for (const q of seen) own[nearest(q.color)].push(q.color); tones = own.map((l, i) => (l.length ? [0, 1, 2].map((k) => l.reduce((s, c) => s + c[k], 0) / l.length) : tones[i])); }
for (const { n, run, quads } of drawn) {
  const s = run[run.length >> 1], lat = round((C[0] + s.p[1] / KY) * 1e6) / 1e6, lon = round((C[1] + s.p[0] / KX) * 1e6) / 1e6, e = (lon - C[1]) * KX, o = (lat - C[0]) * KY, base = height([e * 2, o * 2]);
  const all = new Map(), list = [], faces = new Map();
  const corner = ([x, y, z]) => { const c = [round((x - e) * 10), round((z - low - base) * 10), round((y - o) * 10)], k = c.join(); if (!all.has(k)) { all.set(k, list.length); list.push(c); } return all.get(k); };
  for (const { color, pts, toward } of quads) {
    const c = Array.isArray(color) ? hex(tones[nearest(color)]) : color, ids = pts.map(corner); if (!faces.has(c)) faces.set(c, []);
    for (const t of [[0, 1, 2], [0, 2, 3]]) {
      const [p, q, r] = t.map((i) => list[ids[i]]), u = q.map((v, i) => v - p[i]), v = r.map((w, i) => w - p[i]);
      // East, north and up make a right-handed frame, and corners are saved as east, up and north.
      const normal = [u[2] * v[1] - u[1] * v[2], u[1] * v[0] - u[0] * v[1], u[0] * v[2] - u[2] * v[0]]; if (!normal.some(Boolean)) continue;
      faces.get(c).push(...(normal[0] * toward[0] + normal[1] * toward[1] + normal[2] * toward[2] > 0 ? t : [t[0], t[2], t[1]]).map((i) => ids[i]));
    }
  }
  if (!list.length) continue;
  const { slug, name, id: building, rail } = LINES[n]; count[slug] = (count[slug] ?? 0) + 1;
  let last = [0, 0, 0]; const corners = list.flatMap((c) => { const d = c.map((v, i) => v - last[i]); last = c; return d; });
  const model = { id: `${slug}-${count[slug]}`, name, building, by: BY, at: [lat, lon], source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", land: true, open: true, partly: true, terrainFit: true, replaces: [],
    notes: `The line is from OpenStreetMap. Where the walls stand and how high they are come from the 2021 to 2023 laser scan, ${rail ? "" : "and the colors of the bed from the 2025 aerial photo, both "}by the Institut Cartogràfic i Geològic de Catalunya (CC BY 4.0). ${rail ? "The low wall on top has the color of the concrete blocks beside the tracks in a photo by Pere López Brosa (CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Passeig_del_22_de_juliol_-_20230402_150242.jpg). The color of the walls below it, the strip of street behind it and the openings of the tunnels are estimated." : "The color of the walls, their coping and the strip of street behind it are estimated."} Drawing: site/scripts/art/terrassa-walls.mjs`, corners, faces: [...faces].filter(([, f]) => f.length).map(([c, f]) => [c, "plain", ...f]) };
  saveModel(FOLDER, model); made += list.length;
}
// A click on a riera shows its name.
const facts = json("facts.json"); for (const [id, name] of LINES.map((l) => [l.id, l.name])) facts[id] = { ...facts[id], name };
writeFileSync(`${FOLDER}facts.json`, `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
// Every model stands on the new ground.
for (const f of readdirSync(`${FOLDER}models`)) if (f.endsWith(".json")) scene = addToScene(scene, json(`models/${f}`), C);
writeFileSync(`${FOLDER}scene.json`, JSON.stringify(scene));
console.log(`${pieces.length} pieces, ${made} corners, ${round(walls / 100) / 10} km of walls, colors ${tones.map(hex).join(" ")}`);
// The tracks follow the new ground. The tunnel under the station square at Terrassa Est is 88 m long, and one under 100 m is drawn as open track, which would climb over the square. A link between its two tracks, which nobody sees, keeps it a tunnel.
const reachLat = (place.reach * 1.1) / KY, reachLon = (place.reach * 1.1) / KX, elements = readExtract(EXTRACT, ASKED, [C[0] - reachLat, C[1] - reachLon, C[0] + reachLat, C[1] + reachLon]), [one, two] = [390666621, 390699099].map((id) => elements[0].find((w) => w.id === id));
if (one && two) elements[0].push({ type: "way", id: 1, nodes: [one.nodes[0], two.nodes.at(-1)], geometry: [one.geometry[0], two.geometry.at(-1)], tags: { railway: "rail", tunnel: "yes", layer: "-1", service: "crossover" } });
// The tracks go on until 3 m behind each front, where the dark hides their ends, instead of ending where the map starts the tunnel.
const fronts = rieras.flatMap((r) => r.filter((s) => s.mouth)), isTunnel = (w) => w.tags.tunnel && w.tags.tunnel !== "no", tracks = elements[0].filter((w) => w.tags.railway === "rail" && w.nodes?.length === w.geometry.length && w.id !== 1);
let moved = 0;
for (const t of tracks.filter(isTunnel)) for (const end of [0, -1]) {
  const id = t.nodes.at(end), o = tracks.find((w) => !isTunnel(w) && (w.nodes[0] === id || w.nodes.at(-1) === id)); if (!o) continue;
  const [m] = flat([[t.geometry.at(end).lat, t.geometry.at(end).lon]]), s = fronts.reduce((a, b) => (hypot(a.p[0] - m[0], a.p[1] - m[1]) < hypot(b.p[0] - m[0], b.p[1] - m[1]) ? a : b)); if (hypot(s.p[0] - m[0], s.p[1] - m[1]) > 45) continue;
  const u = [s.out[1] * s.mouth, -s.out[0] * s.mouth], deep = (g) => { const [q] = flat([[g.lat, g.lon]]); return (q[0] - s.p[0]) * u[0] + (q[1] - s.p[1]) * u[1] - 3; };
  const outer = o.nodes[0] === id ? [...o.geometry].reverse() : [...o.geometry], path = [...outer, ...(end ? [...t.geometry].reverse() : t.geometry).slice(1)], i = path.findIndex((g, k) => k && deep(path[k - 1]) < 0 && deep(g) >= 0 && k > outer.length - 8); if (i < 1) continue;
  const [a, b] = [path[i - 1], path[i]], f = deep(a) / (deep(a) - deep(b)), spot = { lat: a.lat + (b.lat - a.lat) * f, lon: a.lon + (b.lon - a.lon) * f };
  // The shared point moves there, and points that it passed go.
  for (const [w, last] of [[o, o.nodes[0] === id ? 0 : -1], [t, end]]) { const keep = w.geometry.map((g, k) => (k === (last ? w.nodes.length - 1 : 0) ? "end" : w === o ? deep(g) < -0.5 : deep(g) > 0.5)); w.geometry = w.geometry.map((g, k) => (keep[k] === "end" ? spot : g)).filter((_, k) => keep[k]); w.nodes = w.nodes.filter((_, k) => keep[k]); }
  moved++;
}
console.log(`${moved} track ends moved to the fronts of their tunnels.`);
// Tracks lie on the highest ground within 2 m, and right behind a front that is the street. So they are laid while the tunnels are dug out for 8 m, and then the real ground comes back.
const kept = readFileSync(`${FOLDER}scene.json`, "utf8");
try { writeFileSync(`${FOLDER}scene.json`, JSON.stringify({ ...JSON.parse(kept), hills: dug(8) })); let turn = 0; await addTrains(FOLDER.slice(0, -1), console.log, { read: async () => elements[turn++] }); } finally { writeFileSync(`${FOLDER}scene.json`, kept); }
for (const t of json("rails.json").tracks) {
  let x = 0, y = 0, z = 0; const line = []; for (let i = 1; i + 2 < t.length; i += 3) line.push([(x += t[i]) / 10, (y += t[i + 1]) / 10, (z += t[i + 2]) / 10 + low]);
  for (const [ex, ey, up] of [line[0], line.at(-1)]) for (const s of fronts) if (hypot(ex - s.p[0], ey - s.p[1]) < 9) { const over = up - min(s.sides[0].bottom, s.sides[1].bottom); if (over > 2.2) throw new Error(`A track lies ${over.toFixed(1)} m over the floor of its tunnel near ${(C[0] + ey / KY).toFixed(5)}, ${(C[1] + ex / KX).toFixed(5)}.`); }
}
