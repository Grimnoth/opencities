// node site/scripts/art/angers-ponts-tram.mjs places/fr/angers .cache/pdl.osm.pbf
// Both paths already have a measured, walkable surface and railings. Keep
// those and the tram survey. Add only the primary structural sections.
// See LESSONS.md for the engineering reports and the open map references.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import angers from "../../../packages/opencities/src/builder/cities/fr-angers.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { readSurvey } from "./angers-tram.mjs";
import { along, glb, shape } from "./tools.mjs";

const folder = process.argv[2] ?? "places/fr/angers";
const read = (file) => JSON.parse(readFileSync(join(folder, file + ".json")));
const place = read("place"), { center } = place, { hills, decks, deckPaths } = read("scene");
const { lines } = readSurvey(process.argv[3] ?? ".cache/pdl.osm.pbf", place);
const axes = project(center), world = ([lat, lon]) => axes.exact({ lat, lon }).map((q) => q / 2);
const metal = "metal #d1d2cb", steel = "metal #929b9b", stone = "concrete #b2afa4";
const tenth = (v) => Math.round(v * 10) / 10;

// Distance eastwards from the western abutment, offset to the north, elevation.
// Use the actual samples retained by the road builder for attaching beams.
function crossing(id) {
  const survey = angers.footbridges[id], width = survey.width;
  const ends = [survey[0], survey.at(-1)].map((q) => q.slice(0, 2));
  const at = ends[0].map((x, i) => +((x + ends[1][i]) / 2).toFixed(6));
  const [x, y] = world(ends[0]), [a, b] = world(ends[1]), [e, n] = world(at);
  const length = Math.hypot(a - x, b - y), u = (a - x) / length, v = (b - y) / length;
  const local = (i, j) => [(i - x) * u + (j - y) * v, (j - y) * u - (i - x) * v];
  const deck = decks.find(([w, i, j], k) => deckPaths?.[k] === "shared" && w === width && Math.hypot(i / 2 - x, j / 2 - y) < 1);
  if (!deck) throw Error("Build the surveyed Angers footbridges before their structures.");
  const nodes = [];
  for (let k = 1; k < deck.length; k += 3)
    nodes.push([...local(deck[k] / 2, deck[k + 1] / 2), deck[k + 2] / 2]);
  const offset = nodes.map(([s, z]) => [s, z]), height = nodes.map(([s, , h]) => [s, h]);
  const level = (s) => along(height, s), middle = (s) => along(offset, s);
  const road = {
    width, ends, height: tenth(level(length / 2)),
    along: survey.map(([lat, lon, alt]) => [lat, lon, tenth(alt - hills.low)]),
  };
  const point = (s, z, h) => [x - e + u * s - v * z, h - road.height + 0.2, n - y - v * s - u * z];
  // The mapped paths bend slightly relative to the tracks. Centre the
  // arch between the trains, not halfway between the deck's outside edges.
  const paths = [];
  for (const { line } of lines) {
    const run = line.map(({ x, y }) => local(x, y)).filter(([s, z]) => s >= -5 && s <= length + 5 && Math.abs(z) < width / 2);
    run.sort((a, b) => a[0] - b[0]);
    if (!run.length || run[0][0] > 1 || run.at(-1)[0] < length - 1) continue;
    // B and C use the same pair of tracks over the Maine.
    if (!paths.some((other) => Math.abs(along(other, length / 2) - along(run, length / 2)) < 0.1)) paths.push(run);
  }
  if (paths.length !== 2) throw Error("Check the two track alignments over the Maine.");
  const median = (s) => (along(paths[0], s) + along(paths[1], s)) / 2;
  for (const path of paths) for (const [s, z] of path) {
    if (s < 0 || s > length) continue;
    if (Math.abs(z - middle(s)) + 1.36 >= width / 2)
      throw Error("A tram no longer follows its deck.");
    if (width === 20 && s < 161 && Math.abs(z - median(s)) < 1.2 + 0.85 + 0.4)
      throw Error("The arch would be too close to a tram.");
  }
  return { at, road, point, length, nodes, median, middle, level };
}

// The abutment spacing is 293 m. A 161 m suspended span is followed by
// 32, 40, 35 and 25 m spans. The 149 m dimension is for the arch feet.
function confluences(g, { point, length, median, middle, level, nodes }, far) {
  const C0 = (length - 293) / 2, s0 = C0 + 80.5;
  const axis = (s, z, h) => point(s, median(s) + z, h);
  const top = level(s0) + 12.30, radius = 98;
  // Tangents to the circular steel box from the two concrete springings.
  const half = 74.5, drop = radius - 26;
  const cut = radius * Math.sin(Math.atan2(half, drop) - Math.acos(radius / Math.hypot(half, drop)));
  const arc = (x) => top - radius + Math.sqrt(radius ** 2 - x ** 2);
  function profile(x, depth, width, toe) {
    const s = s0 + x, y = Math.abs(x) > cut + 1e-5 ? top - 26 : arc(x);
    return [[-toe, -depth], [toe, -depth], [width, 0], [-width, 0]].map(([r, h]) => axis(s, r / 2, y + h));
  }
  const arms = Array.from({ length: 25 }, (_, i) => profile(cut * (i / 12 - 1), 1.22, 1.4, 0.8));
  g.skin(metal, arms, { base: true });
  for (const sign of [-1, 1]) {
    const leg = [profile(cut * sign, 1.6, 1.7, 1.15), profile(half * sign, 2.45, 1.7, 1.4)];
    g.skin(stone, sign > 0 ? leg : leg.reverse(), { base: true });
  }
  // Five metre pitch at the deck. Represent each pair once in the far view.
  for (let i = -8; i <= 8; i++) {
    const s = s0 + i * 5, end = s0 + (s - s0) * (radius - top + level(s)) / radius;
    const high = arc(end - s0) - 1.15;
    for (const dz of far ? [0] : [-0.24, 0.24])
      g.bar(steel, axis(s, dz, level(s)), axis(end, dz, high), far ? 0.17 : 0.083);
  }
  // Join the existing 45 cm path slab to the deeper box below it.
  g.skin(steel, nodes.map(([s, z, h]) =>
    [[-9.05, 0.34], [-4.6, 1.19], [0, 1.43], [4.6, 1.19], [9.05, 0.34]]
      .map(([r, down]) => point(s, z + r, h - down))), { base: true });
  for (const distance of [161, 193, 233, 268]) {
    const s = C0 + distance;
    for (const sign of [-1, 1]) {
      const z = middle(s) + sign * 3.9;
      const ring = (w, d, y) => [[-w, -d], [w, -d], [w, d], [-w, d]].map(([i, j]) => point(s + i, z + j, y));
      g.skin(stone, [ring(0.65, 0.82, 16 - hills.low), ring(0.5, 0.6, level(s) - 1.08)]);
    }
  }
  if (!far) for (const sign of [-1, 1]) {
    const edge = (s) => axis(s, sign * 1.02, level(s) + 0.16);
    for (let s = C0 + 20; s < C0 + 140; s += 10) g.bar(steel, edge(s), edge(s + 10), 0.24, 0.34);
  }
}

// The OSM surface stops just short of the end bearings. Keep the 58 m
// central opening and share the difference between the two approach spans.
function arts(g, { point, length, middle, level, nodes }, far) {
  const left = (length - 135.2) / 2 + 39.7, right = left + 58;
  const at = (s, z, h) => point(s, middle(s) + z, level(s) + h);
  const girder = "paint #638077";
  const water = 18.6 - hills.low, seat = water + 0.76;
  for (const s of [left, right]) {
    const ellipse = (w, d, y) => Array.from({ length: 12 }, (_, i) => {
      const t = Math.PI * i / 6;
      return point(s + w * Math.cos(t), middle(s) + d * Math.sin(t), y);
    });
    g.skin(stone, [ellipse(1.7, 2.5, water - 2), ellipse(1.18, 1.83, seat)]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const start = point(s + a * 0.38, middle(s) + b * 0.6, seat - 0.12);
      g.bar(steel, start, at(s + a * 8.6, b * 3.93, -0.5), 0.53, 0.51);
    }
  }
  const span = nodes.map(([s]) => s).concat([left - 8, left + 8, right - 8, right + 8]).sort((a, b) => a - b);
  const depth = (s) => along([[left - 8, 1.1], [left + 8, 1.65], [right - 8, 1.65], [right + 8, 1.1]], s);
  for (const sign of [-1, 1]) {
    g.skin(girder, span.map((s) => [[-0.44, -0.62], [0.44, -0.62], [0.44, depth(s) - 0.62], [-0.44, depth(s) - 0.62]]
      .map(([z, h]) => at(s, sign * 3.93 + z, h))), { base: true });
    if (!far) for (let i = 1; i < nodes.length; i++) {
      const [s] = nodes[i - 1], [t] = nodes[i], p = (a) => at(a, sign * 5.94, 0.01);
      g.bar("paint #ac9580", p(s), p(t), 3, 0.11);
    }
  }
}

const temp = mkdtempSync(join(tmpdir(), "angers-tram-"));
try {
  for (const [id, name, building, way, draw, notes] of [
    ["pont-confluences", "Pont Confluences", "w620138602", 243232984, confluences,
      "Axial arch and approaches from AFGC engineering dimensions. The hanger pattern, springings, concrete supports and colours are estimated."],
    ["pont-des-arts-et-metiers", "Pont des Arts et Métiers", "w676297076", 692845108, arts,
      "Spans and steel girders from the public works notice. The two sets of four braces, pier sections, surface colours and boardwalks are schematic."],
  ]) {
    const bridge = crossing(way);
    function model(far) {
      const g = shape(), file = join(temp, far ? "far.glb" : "near.glb");
      draw(g, bridge, far);
      writeFileSync(file, glb(g));
      return file;
    }
    await addLandmark(folder, model(false), {
      id, name, building, at: bridge.at, road: bridge.road, terrainFit: true, plain: model(true),
      by: "Alexandrevbr", source: "https://www.data.gouv.fr/datasets/mns-lidar-hd", license: "CC-BY-4.0",
      notes: notes + " Simplified structural sections follow the existing OpenStreetMap and IGN LiDAR HD deck and tram survey. See LESSONS.md.",
    }, console.log);
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
