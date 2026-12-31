// What the scripts of San Francisco's road tunnels share: the ground survey, finer ground at both ends, the road through the hill, and the shapes around the openings.
// The map's builder leaves tunnels out, and heights 32 m apart have no cutting, so without these scripts the road stops on the hillside.
import { createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { Readable } from "node:stream";
import { finished } from "node:stream/promises";
import sharp from "sharp";
import { finerGround } from "../../../packages/opencities/src/builder/finer.mjs";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { addToScene } from "../../../packages/opencities/src/builder/landmark.mjs";
import { toUtm } from "../../../packages/opencities/src/builder/lidarbc.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";

const { round, hypot, floor, max, min, cos, PI } = Math;
const root = new URL("../../../", import.meta.url).pathname, folder = `${root}places/us/san-francisco/`;
let scene = JSON.parse(readFileSync(`${folder}scene.json`, "utf8"));
const { center } = JSON.parse(readFileSync(`${folder}place.json`, "utf8")), [LAT, LON] = center, KX = METERS * cos((LAT * PI) / 180);

/** A spot as meters east and north of the map's center, and back. */
export const at = ([lat, lon]) => [(lon - LON) * KX, (lat - LAT) * METERS];
const latlon = ([x, y]) => [round((LAT + y / METERS) * 1e6) / 1e6, round((LON + x / KX) * 1e6) / 1e6];

/**
 * The bare ground of the USGS 3D Elevation Program, every meter, between two corners in the southwest and northeast. The survey takes bridges off, so only roads on the ground can be read.
 * `tiles` are squares of 10 km by name, with the number of their north edge. Each is 10,012 m wide, with its northwest corner 6 m outside the round number.
 * It answers with a function that gives the height at meters east and north of the map's center.
 */
export async function survey(project, tiles, southwest, northeast) {
  const [[W, S], [E, N]] = [toUtm(...southwest, 10), toUtm(...northeast, 10)].map((p) => p.map(floor)), wide = E - W, up = new Float32Array(wide * (N - S)).fill(NaN);
  mkdirSync(`${root}.cache`, { recursive: true });
  for (const [name, edge] of tiles) {
    const file = `${root}.cache/${name}`, north = edge * 10000 + 6, top = max(0, north - N), high = min(10012, north - S) - top;
    if (high <= 0) continue;
    if (!existsSync(file)) {
      console.log(`Downloading ${name}`);
      const r = await fetch(`https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/${project}/TIFF/${name}`);
      if (!r.ok) throw new Error(`${name}: ${r.status}`);
      await finished(Readable.fromWeb(r.body).pipe(createWriteStream(`${file}.part`)));
      renameSync(`${file}.part`, file);
    }
    const { data, info } = await sharp(file, { limitInputPixels: false }).extract({ left: W - 539994, top, width: wide, height: high }).raw({ depth: "float" }).toBuffer({ resolveWithObject: true });
    const v = new Float32Array(data.buffer, data.byteOffset, data.length / 4);
    for (let r = 0; r < high; r++) for (let c = 0; c < wide; c++) { const h = v[(r * wide + c) * info.channels]; if (h > -100) up[(N - north + top + r) * wide + c] = h; }
  }
  return (x, y) => { const [e, n] = toUtm(LAT + y / METERS, LON + x / KX, 10), v = up[(N - 1 - floor(n)) * wide + floor(e) - W]; return Number.isNaN(v) ? undefined : v; };
}

/** The road's own height at a spot on it: the middle one of the survey's heights around, so a car or a sign in the scan doesn't count. */
export const roadHeight = (ground, [x, y]) => { const near = []; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) near.push(ground(x + i, y + j)); return near.filter((v) => v !== undefined).sort((a, b) => a - b)[floor(near.length / 2)]; };
const nearest = ([x, y], l) => l.slice(1).map((b, i) => { const a = l[i], dx = b[0] - a[0], dy = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))), p = [a[0] + dx * t, a[1] + dy * t]; return { p, far: hypot(x - p[0], y - p[1]) }; }).reduce((a, b) => (b.far < a.far ? b : a));

/** One tube, from the spot where the pavement ends in the south to the one in the north. */
export function tube(south, north) {
  const [a, b] = [at(south), at(north)], long = hypot(b[0] - a[0], b[1] - a[1]), way = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  /** How far a spot is along the tube, and to its right. */
  const along = ([x, y]) => (x - a[0]) * way[0] + (y - a[1]) * way[1], aside = ([x, y]) => (x - a[0]) * way[1] - (y - a[1]) * way[0];
  /** The map's own roads up to each end, from west to east, with the spot where each meets it. */
  const ends = [[a, -1], [b, 1]].map(([p, out]) => scene.roads.map((r, i) => ({ i, line: Array.from({ length: (r.length - 1) / 2 }, (_, k) => [r[1 + k * 2] / 2, r[2 + k * 2] / 2]) })).filter(({ line: l }) => l.some((q) => hypot(q[0] - p[0], q[1] - p[1]) < 6) && l.some((q) => (along(q) - along(p)) * out > 60)).map(({ i, line: l }) => ({ i, line: l, end: hypot(l[0][0] - p[0], l[0][1] - p[1]) < 6 ? l[0] : l.at(-1) })).sort((p, q) => p.end[0] - q.end[0]));
  if (!ends[0].length || ends[0].length !== ends[1].length) throw new Error("The map no longer has the same roads at each end of the tunnel.");
  return { a, b, long, way, along, aside, ends, south: latlon(a), north: latlon(b) };
}

/**
 * The survey's ground, with the road up to the openings as even as the road itself. `half` is how far that reaches from the middle of each of the map's roads.
 * The heights are 4 m apart, so it has to be 4 m more than half the road, or a bank climbs over its edge. For the same reason the hill behind a front begins one square later.
 * `clear` is how far from an opening the survey still has the road itself. Nearer than that, it climbs to the ground above, so the road goes on from there at the tunnel's own grade.
 * `bank` keeps the ground in front of a wall low: it may rise by that many meters for each meter from the even part, and more from 12 m before the wall. The survey runs in a slope from the foot of a wall to its top, which would bury it.
 */
export const evened = (ground, tubes, half, clear = 0, grades = [], bank = Infinity) => (x, y) => {
  let best = { far: Infinity }, most = Infinity;
  const road = ({ t, p, grade }) => {
    const s = t.along(p), more = s < t.long / 2 ? max(0, s + clear) : min(0, s - t.long - clear);
    return roadHeight(ground, [p[0] - t.way[0] * more, p[1] - t.way[1] * more]) + grade * more;
  };
  for (const [n, t] of tubes.entries()) {
    const s = t.along([x, y]);
    if (s > 6.5 && s < t.long - 6.5) continue;
    // Beside a front, the road counts as going straight on into the hill.
    const past = s < t.long / 2 ? max(0, s) : min(0, s - t.long), q = [x - t.way[0] * past, y - t.way[1] * past];
    for (const { line } of t.ends.flat()) { const c = { ...nearest(q, line), t, grade: grades[n] ?? 0 };
      if (c.far < best.far) best = c;
      const before = s < t.long / 2 ? -s : s - t.long;
      if (bank < Infinity && before < 40 && c.far < 40) most = min(most, road(c) + max(0, c.far - half) * bank + max(0, before - 12));
    }
  }
  if (best.far < half) return road(best);
  const up = ground(x, y);
  return up === undefined ? up : min(up, most);
};

/** Cuts the ground around `spots`, each [latitude, longitude, meters], into finer squares, beside the ones that are there. Only once: they also move the corners that they share with the ordinary squares, so a second reading would choose others. */
export async function putGround(spots, read) {
  const { fine, ...plain } = scene.hills, { half, across } = plain, cell = (2 * half) / (across - 1), list = (f) => { let k = 0, up = 0; return (f?.squares ?? []).map((s, n) => [(k += s), f.steps.slice(n * f.across ** 2, (n + 1) * f.across ** 2).map((v) => (up += v))]); }, had = list(fine);
  if (had.some(([k]) => { const [x, y] = [((k % across) + 0.5) * cell - half, half - (floor(k / across) + 0.5) * cell]; return spots.some(([lat, lon, r]) => { const p = at([lat, lon]); return hypot(p[0] - x, p[1] - y) <= r; }); })) return;
  const now = await finerGround(plain, center, spots, ([lat, lon]) => { const [x0, y0] = at([lat, lon]); return (x, y) => read(x0 + x, y0 + y); }), all = [...had, ...list(now.fine)].sort((p, q) => p[0] - q[0]);
  let square = 0, last = 0;
  scene.hills = { ...now, fine: { across: now.fine.across, squares: all.map(([k]) => { const s = k - square; square = k; return s; }), steps: all.flatMap(([, up]) => up.map((v) => { const s = v - last; last = v; return s; })) } };
}

/** Lays each road through the hill, `wide` meters wide, on an even grade from one end to the other. */
export function putRoads({ ends: [south, north], along, long }, wide, from, to) {
  south.forEach((_, side) => {
    // It goes on for 1.5 m over the road outside. If both ended at the same spot, a strip of the ground would show between them. There it goes down into that road, so its end never stands up as a pale line.
    const [start, stop] = side ? [south[side].end, north[side].end] : [north[side].end, south[side].end], over = 1.5 / hypot(stop[0] - start[0], stop[1] - start[1]);
    const [a, b] = [[start, stop], [stop, start]].map(([p, q]) => [p[0] + (p[0] - q[0]) * over, p[1] + (p[1] - q[1]) * over]), deck = [wide], parts = round(long / 40), put = (p, over) => deck.push(round(p[0] * 2), round(p[1] * 2), round((from + ((to - from) * along(p)) / long + over) * 20) / 10);
    // A road is level from side to side and the ground isn't, so its end goes under the lowest spot there.
    const across = [(b[1] - a[1]) / hypot(b[0] - a[0], b[1] - a[1]), (a[0] - b[0]) / hypot(b[0] - a[0], b[1] - a[1])], up = groundOf(scene.hills);
    const tip = (p) => deck.push(round(p[0] * 2), round(p[1] * 2), floor((min(...Array.from({ length: 9 }, (_, i) => ((i / 4 - 1) * (wide + 2)) / 2).map((d) => up(p[0] + across[0] * d, -(p[1] + across[1] * d)))) - 0.05) * 20) / 10);
    tip(a);
    for (let i = 0; i <= parts; i++) put([start[0] + ((stop[0] - start[0]) * i) / parts, start[1] + ((stop[1] - start[1]) * i) / parts], 0.1);
    tip(b);
    const near = (d, n) => hypot(d.at(n) - deck.at(n), d.at(n + 1) - deck.at(n + 1)) < 8, old = scene.decks.findIndex((d) => near(d, 1) && near(d, -3)), k = old < 0 ? scene.decks.length : old;
    scene.decks[k] = deck;
    // `oneWay` only lists roads of 9 m and wider, which have cars.
    if (wide >= 9 && !scene.oneWay.decks.includes(k)) scene.oneWay.decks.push(k);
  });
}

/** The map draws every freeway 16 m wide. Where it has fewer lanes, that would climb both walls of the cutting. */
export function narrow({ ends }, wide) {
  for (const { i } of ends.flat()) scene.roads[i][0] = wide;
  scene.oneWay.roads = scene.oneWay.roads.filter((i) => scene.roads[i][0] >= 9);
}

/** Puts cars on the road through a tunnel, and on every piece of the same width before and after it. Only roads of 9 m and wider have cars by themselves. */
export function putCars({ ends: [south, north] }) {
  const pieces = ["decks", "roads"].flatMap((list) => scene[list].map((r, i) => { const step = list === "decks" ? 3 : 2, p = []; for (let k = 1; k < r.length; k += step) p.push([r[k] / 2, r[k + 1] / 2]); return { list, i, wide: r[0], p }; }));
  const way = ([a, b]) => { const d = hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1], minus = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const drives = south.map((_, side) => {
    const [from, to] = side ? [south[side].end, north[side].end] : [north[side].end, south[side].end], tunnel = pieces.find(({ list, p }) => list === "decks" && hypot(...minus(p[0], from)) < 4 && hypot(...minus(p.at(-1), to)) < 4), drive = [tunnel];
    // The piece that goes on within 25 m. Bridges and the ground's road overlap a little, so it may begin before the end.
    const grow = (end, ahead) => {
      for (;;) {
        const { p } = end(), on = ahead ? way(p.slice(-2)) : way(p), spot = ahead ? p.at(-1) : p[0], out = ahead ? 1 : -1;
        const next = pieces.filter((q) => {
          const [near, far] = ahead ? [q.p[0], q.p.at(-1)] : [q.p.at(-1), q.p[0]];
          return q.wide === tunnel.wide && !drive.includes(q) && hypot(...minus(near, spot)) < 25 && dot(way(ahead ? q.p : q.p.slice(-2)), on) > 0.8 && dot(minus(far, spot), on) * out > -1;
        }).sort((q, r) => (q.list > r.list ? 1 : -1) * (q.list !== r.list) || out * (dot(ahead ? q.p[0] : q.p.at(-1), on) - dot(ahead ? r.p[0] : r.p.at(-1), on)))[0];
        if (!next) return;
        if (ahead) drive.push(next); else drive.unshift(next);
      }
    };
    grow(() => drive.at(-1), true);
    grow(() => drive[0], false);
    return drive.map(({ list, i }) => [list, i]);
  });
  scene.drives = [...(scene.drives ?? []).filter((d) => !d.some(([l, i]) => drives.some((e) => e.some(([m, j]) => m === l && j === i)))), ...drives];
  return drives;
}

/** Bridges had their heights from the coarse ground. Where one meets the road on the new ground, its last 60 m go up or down to it, so nothing hops there. */
export function meetGround(drives) {
  const up = groundOf(scene.hills);
  for (const drive of drives) for (const [k, [list, i]] of drive.entries()) if (list === "roads") for (const step of [-1, 1]) {
    // The road through a tunnel has roads at both ends, and its heights are its own.
    if (drive[k + step * 2]?.[0] === "roads") continue;
    let last = null, gone = 0, off = 0;
    for (let n = k + step; drive[n]?.[0] === "decks" && gone < 60; n += step) {
      const deck = scene.decks[drive[n][1]], points = Array.from({ length: (deck.length - 1) / 3 }, (_, j) => 1 + j * 3);
      for (const j of step < 0 ? points.reverse() : points) {
        const [x, y] = [deck[j] / 2, deck[j + 1] / 2];
        if (last) gone += hypot(x - last[0], y - last[1]); else off = up(x, -y) + 0.1 - deck[j + 2] / 2;
        last = [x, y];
        if (gone < 60) deck[j + 2] = round((deck[j + 2] + off * 2 * (1 - gone / 60)) * 10) / 10;
      }
    }
  }
}

/** Collects a model's faces. A point is [across, up, along] in meters from the south end of a tube, in the direction of traffic going north. */
export function shape({ way }) {
  const corners = [], colors = new Map();
  let last = [0, 0, 0];
  const point = ([across, up, on]) => { const now = [across * way[1] + on * way[0], up, on * way[1] - across * way[0]].map((v) => round(v * 10)); corners.push(...now.map((v, i) => v - last[i])); last = now; return corners.length / 3 - 1; };
  const faces = (color, kind = "plain") => { const key = `${color} ${kind}`; if (!colors.has(key)) colors.set(key, [color, kind]); return colors.get(key); };
  return {
    /** Four corners that a viewer in front of them sees counterclockwise. */
    quad(color, points, kind) { const [a, b, c, d] = points.map(point); faces(color, kind).push(a, b, c, a, c, d); },
    corners, faces: () => [...colors.values()],
  };
}

/** Puts a shape on the map, and names it after the way on OpenStreetMap that it stands for. */
export function putModel(id, name, building, spot, { corners, faces }, notes, page = name) {
  const model = { id, name, building, by: "andyszy", at: spot, source: "https://www.usgs.gov/3d-elevation-program", license: "CC0-1.0", open: true, notes, corners, faces: faces() };
  mkdirSync(`${folder}models`, { recursive: true });
  writeFileSync(`${folder}models/${id}.json`, `${JSON.stringify(model)}\n`);
  scene = addToScene(scene, model, center);
  const facts = readFileSync(`${folder}facts.json`, "utf8");
  if (!JSON.parse(facts)[building]) writeFileSync(`${folder}facts.json`, facts.replace(/\n\}\s*$/, () => `,\n"${building}":${JSON.stringify({ name: page })}\n}\n`));
}

/** Writes the map, and each tunnel in place.json in place of the one that begins at the same spot. */
export function save(tunnels) {
  writeFileSync(`${folder}scene.json`, JSON.stringify(scene));
  const text = readFileSync(`${folder}place.json`, "utf8"), own = tunnels.map((t) => JSON.stringify(t.from.slice(0, 2))), rest = (JSON.parse(text).tunnels ?? []).filter((t) => !own.includes(JSON.stringify(t.from.slice(0, 2))));
  const all = [...rest, ...tunnels].sort((a, b) => a.from[0] - b.from[0] || a.from[1] - b.from[1]).map((t) => `    ${JSON.stringify(t)}`).join(",\n");
  writeFileSync(`${folder}place.json`, text.replace(/ {2}"tunnels": \[\n[^]*?\n {2}\],\n/, "").replace('  "sources": [', () => `  "tunnels": [\n${all}\n  ],\n  "sources": [`));
}
export const meters = (v) => round(v * 100) / 100;
