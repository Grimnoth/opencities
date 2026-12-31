// Run after npm run new, roads or bridges, from the repository root:
// node site/scripts/art/brisbane-bridges.mjs [folder] [output folder for the lights]
// The notes in bridges/*.json give the starting spans and the estimates.
// Here we fit the beams to the roads and add the other crossings. See
// “Bridge sizes” in places/au/brisbane/SOURCES.md for the measurements.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { along } from "./tools.mjs";

const folder = process.argv[2] ?? "places/au/brisbane", output = process.argv[3];
const read = (name) => JSON.parse(readFileSync(join(folder, name + ".json"), "utf8"));
const { center } = read("place"), scene = read("scene"), geo = project(center), ground = groundFrom(scene.hills, true);
if (center.join() !== "-27.469,153.029" || scene.hills.low !== -5) throw Error("Check the Brisbane origin and sea level.");
const { abs, hypot, max, min, round } = Math, sides = [-1, 1], tenth = (x) => round(x * 10) / 10;
const point = ([lat, lon]) => geo.exact({ lat, lon }), coords = ([x, y]) => {
  const { lat, lon } = geo.from([x, y]);
  return [+lat.toFixed(7), +lon.toFixed(7)];
};
const range = (n) => Array.from({ length: n + 1 }, (_, i) => i);
const pairs = (list, draw) => list.slice(1).forEach((b, i) => draw(list[i], b, i));
const spans = (a, b, n) => range(n).map((i) => a + (b - a) * i / n);
const lineOf = (d) => Array.from({ length: (d.length - 1) / 3 }, (_, i) => d.slice(i * 3 + 1, i * 3 + 4));
const beams = [], drawn = new Set();
const concrete = "#d4cbc0", light = "#eeeae0", shade = "#82898a", wire = "#c5cbc9";
scene.deckPaths ??= {};
scene.deckColors ??= scene.decks.map(() => "");

// The map stores horizontal coordinates in half meters. Use meters for all
// dimensions and heights here. A beam is the map's usual square section.
function beam(color, size, a, b) {
  const end = ([x, y, h]) => [tenth(x), tenth(y), tenth(2 * h)];
  const p = end(a), q = end(b);
  if (![...p, ...q, size].every(Number.isFinite) || size <= 0 || p.join() === q.join()) throw Error("Bad beam " + [color, size, p, q]);
  beams.push([color, round(size * 500) / 1000, ...p, ...q]);
}
function frame([x, y], [u, v]) {
  const length = hypot(u - x, v - y) / 2, c = (u - x) / length, s = (v - y) / length;
  const at = (a, m = 0, h = 0) => [x + c * a - s * m, y + s * a + c * m, h];
  const local = ([i, j]) => [((i - x) * c + (j - y) * s) / 4, ((j - y) * c - (i - x) * s) / 4];
  const bar = (color, size, a, b) => beam(color, size, at(...a), at(...b));
  return { length, at, local, bar };
}
// Apply the same frame to a bridge's approaches. Discard the old drawing
// within this strip, including the plain span drawn by npm run bridges.
function strip(f, start = 0, end = f.length, wide = 21) {
  const inside = (p, width = wide) => {
    const [s, m] = f.local(p);
    return s > start - 8 && s < end + 8 && abs(m) < width;
  };
  scene.beams = (scene.beams ?? []).filter((b) => !(inside(b.slice(2, 4)) && inside(b.slice(5, 7))));
  return { ...f, inside };
}
function crossing(id, start, end, wide) {
  const spec = read("bridges/" + id);
  drawn.add(spec.name);
  return { ...strip(frame(...spec.ends.map(point)), start, end, wide), spec };
}
// Sample the same triangles the viewer uses. An approach that ends on
// a hillside should not leave a step when the ground grid changes.
function land([x, y]) {
  return [x, y, ground([x, y]) + 0.055];
}
function deckIndex(a, b) {
  const same = (d, p, j) => hypot(d[j] - p[0], d[j + 1] - p[1]) < 2;
  return scene.decks.findIndex((d) => same(d, a, 1) && same(d, b, d.length - 3));
}
function deck(width, line, path, color, index = deckIndex(line[0], line.at(-1))) {
  if (index < 0) index = scene.decks.length;
  scene.decks[index] = [width, ...line.flatMap(([x, y, h]) => [tenth(x), tenth(y), tenth(2 * h)])];
  if (path) scene.deckPaths[index] = path;
  scene.deckColors[index] = color;
}
// Even a string with one color pulses up close. Single bulbs stay on.
// Measure from the ground under each lamp, including over the riverbanks.
const bulbs = [], washes = [], blue = "#387aff", gold = "#ffbf45";
function lamps(points, size, ...colors) {
  bulbs.push({ at: points.map((p) => [...coords(p), tenth(p[2] - ground(p))]), colors, size });
}
// Vertical beams have square faces aligned to the map. The viewer sets
// the light 35 cm outside the outline, relative to the average ground.
// It moves each side out on its own. With a width and a depth, the sides can
// cross at the corners so the light still meets there.
function flood([x, y], width, low, high, color, strength) {
  const [wide, deep = wide, k = 0] = [width].flat();
  const corners = k ? [[-1, -1, -k, 0], [1, -1, k, 0], [1, -1, 0, -k], [1, 1, 0, k], [1, 1, k, 0], [-1, 1, -k, 0], [-1, 1, 0, k], [-1, -1, 0, -k]].map(([i, j, u, v]) => [x + i * wide + u, y + j * deep + v])
    : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * wide, y + j * deep]);
  const base = corners.reduce((sum, p) => sum + ground(p), 0) / corners.length;
  washes.push({ outline: corners.map(coords), base: max(0.1, tenth(low - base)), top: tenth(high - base), color, strength, look: "light" });
}

// South to north, starting at the end of the 82 m anchor span. Follow the
// curve in Bradfield Highway south of the steel approaches.
function story() {
  const { spec, at, local, bar, length, inside } = crossing("story-bridge", -555, undefined, 36);
  const steel = spec.color, dark = "#6c7371", rail = "#286158", girder = "#526665", half = spec.width / 2;
  // Ease the approach west by up to two meters between the flats on
  // Kangaroo Point. The two mapped walls are only 26.5 m apart here.
  const step = length / 38, u = (i) => i * step, axis = [[-550, 19], [-522.5, 16], [-488, 9.55], [-463, 5.9], [-422, 1.87], [-385, 0.56], [-313, 1.39], [-290, 1.18], [-142, 1.58], [-102, 1.34], [0, 0]];
  const mid = (s) => along(axis, s);
  // The path overhang varies along the curve. Follow each OSM way within
  // the 1.25 m tolerance used by road-facts to match lane directions.
  const lanes = [...axis.slice(0, 5), [-385, 0.09], [-313, 0.49], [-290, 0.52], [-142, 0.74], [-102, 0.82], [0, 0]];
  const profile = [[-550, 22.6], [-522.5, 23.55], [-488, 24.75], [-410, 26.4], [-300, 28.6], [-200, 30.75], [-100, 33.1], [0, 35.5], [u(7), 37], [u(15), 38], [u(23), 38], [u(31), 36.6], [u(35), 35.3], [length, 33.5]];
  const road = (s) => along(profile, s);
  // Bring the outer footways and their rails just inside the building
  // line on either side of the approach. Leave the steel spans full width.
  const inset = (s) => along([[-410, 0], [-385, 0.4], [-102, 0.4], [0, 0]], s);
  const pos = (s, m, h) => at(s, mid(s) + m - (abs(m) > 10.5 ? Math.sign(m) * inset(s) : 0), road(s) + h);
  const run = (color, size, list, m, h) => pairs(list, (a, b) => beam(color, size, pos(a, m, h), pos(b, m, h)));

  // Two one-way roads. Their map widths include the outside footways. Leave
  // the lane paint and traffic to the road renderer. Paths are real decks too.
  const cuts = [...new Set([...axis.map(([s]) => s), ...profile.map(([s]) => s)])].sort((a, b) => a - b);
  for (const side of sides) {
    const north = side > 0;
    const paths = north ? [[[1327, -311], [1334, 734]], [[1334, 734], [1312, 1623]]] : [[[1352, 734], [1357, -242]], [[1331, 1624], [1352, 734]]];
    for (const [a, b] of paths) {
      const index = deckIndex(a, b);
      if (index < 0) throw Error("Check the line of Bradfield Highway at " + a);
      const [start, end] = [a, b].map((p) => local(p)[0]);
      const line = cuts.filter((s) => s > min(start, end) + 2 && s < max(start, end) - 2).map((s) => at(s, along(lanes, s) + side * 4.65, road(s)));
      if (!north) line.reverse();
      deck(9.1, [[...a, road(start)], ...line, [...b, road(end)]], "", girder, index);
    }
    const walk = cuts.map((s) => pos(s, side * 11.85, 0.18));
    const previous = deckIndex(walk[0],walk.at(-1));
    walk.unshift(land(pos(-565,side * 11.85,0)));
    walk.push(land(pos(length + 7,side * 11.85,0)));
    deck(3.1,walk,"walk",girder,previous < 0 ? undefined : previous);
    // The paths have their own railings. Paint the handrails green and
    // add the leaning top of the river-side screen at each panel joint.
    run(rail, 0.17, cuts, side * 13.32, 1.32);
    run(rail, 0.14, cuts, side * 10.8, 1.3);
    run("#a0a8a6", 0.1, cuts.filter((s) => s >= 0), side * 12.7, 3.55);
    for (const s of [...spans(-488,0,32).slice(0,-1), ...spans(0,length,38)]) {
      beam(rail,0.13,pos(s,side * 10.8,0.11),pos(s,side * 10.8,1.3));
      if (s >= 0) beam("#abb2b1",0.14,pos(s,side * 13.32,1.32),pos(s,side * 12.7,3.55));
    }
    run(girder, 0.58, cuts, side * 13.1, -0.46);
    run(girder, 1.81, cuts.filter((s) => s >= -488 && s <= 0), side * 9.9, -0.96);
  }
  // The short piece of road rising into Fortitude Valley and the adjoining
  // section of the southern approach meet the long decks at shared nodes.
  for (const d of scene.decks) for (let i = 1; i < d.length; i += 3) {
    if ([[1312,1623],[1331,1624],[1327,-311],[1357,-242]].some(([x,y]) => d[i] === x && d[i + 1] === y)) d[i + 2] = tenth(2 * road(local(d.slice(i, i + 2))[0]));
  }
  // A very short split of the southbound carriageway just beyond the
  // last truss is shared by two lanes coming up out of the cutting.
  for (const d of scene.decks) for (let i=1;i<d.length;i+=3) {
    if (d[i]===1331 && d[i+1]===1627) d[i+2]=67;
    if (d[i]===1333 && d[i+1]===1638) d[i+2]=tenth(2*land([1333,1638])[2]);
  }
  scene.posts = scene.posts.filter((p) => !(p[4] === 12 && inside(p, 22) && local(p)[0] > -497));

  // Each half has seven anchor panels, eight cantilever panels and half
  // the eight-panel suspended span. At each end a short slope meets the
  // curved outer chord. K braces point away from the two peaks.
  const rise = [0, 8.7, 16.5, 19.4, 23, 28, 34.5, 42, 35.3, 29.6, 24.8, 20.9, 17.9, 15.6, 13.9, 12.7, 12.6, 12.5, 12.5, 12.5];
  const crown = (i) => road(u(i)) + rise[min(i, 38 - i)];
  const low = (i) => road(u(i)) - 1.35;
  const web = (i) => road(u(i)) + (crown(i) - road(u(i))) * 0.37;
  const nodes = range(38);
  for (const side of sides) {
    const m = side * half;
    const node = (i, y) => [u(i), m, y(i)];
    pairs(nodes, (i, j) => {
      bar(steel, 1.44, node(i, crown), node(j, crown));
      bar(dark, 1.14, node(i, low), node(j, low));
      const k = min(i, 37 - i), left = i < 19, inner = left ? j : i, outer = left ? i : j;
      if (k >= 1 && k <= 13) {
        const [a, b] = k < 7 ? [inner, outer] : [outer, inner];
        bar(steel, 0.96, node(a, crown), node(b, web));
        bar(steel, 0.86, node(a, low), node(b, web));
      } else if (k >= 14) {
        bar(steel, 0.82, node(i, i % 2 ? low : crown), node(j, i % 2 ? crown : low));
      }
      if (i > 0 && j < 38) bar(dark, 0.35, node(i, crown), [u(j), -m, crown(j)]);
    });
    for (const i of nodes.slice(1, -1)) {
      const k = min(i, 38 - i);
      bar(steel, k === 7 ? 1.58 : k === 15 ? 1.12 : 0.69, node(i, low), node(i, crown));
    }
    // Three lamps per panel. Keep the peaks blue and the middle gold.
    const peaks = [], middle = [], slopes = [], edge = [];
    pairs(nodes, (i, j) => {
      const k = min(i, 37 - i), row = k >= 16 ? middle : k >= 11 && k < 14 ? slopes : peaks;
      for (const t of [1 / 6, 1 / 2, 5 / 6]) {
        const s = u(i + t), h = crown(i) + (crown(j) - crown(i)) * t;
        row.push(at(s, m + side * 0.42, h + 1.08));
        edge.push(pos(s, side * 13.53, -0.41));
      }
    });
    lamps(peaks, 6.2, blue);
    lamps(middle, 6.2, gold);
    // The viewer spreads two turns over a row and swaps colors halfway.
    // Pair one lamp on each slope. Each set of nine then fades in place.
    const halfRow = slopes.length / 2;
    for (let i = 0; i < halfRow; i++) lamps([slopes[i], slopes[i + halfRow]], 6.2, blue, gold);
    lamps(edge, 3.8, gold);
    // The warm light at the foot of each upright stays the same as the
    // colors change overhead. The posts are wider at the towers.
    lamps(nodes.slice(1, -1).map((i) => {
      const k = min(i, 38 - i), outside = k === 7 ? 0.95 : k === 15 ? 0.72 : 0.5;
      return pos(u(i), m + side * outside, 4.85);
    }), 4.5, "#ffdb96");
    for (const i of [7, 31]) flood(at(u(i), m), 1.04, road(u(i)) + 0.4, crown(i), blue, 0.96);
  }
  for (const i of [7, 31]) {
    lamps([-8, -4, 0, 4, 8].map((m) => at(u(i), m, crown(i) + 0.49)), 5.8, blue);
  }

  for (const i of nodes) {
    const s = u(i), y = road(s), h = crown(i);
    bar(girder, 0.95, [s, -13.1, y - 1.6], [s, 13.1, y - 1.6]);
    if (!i || i === 38) continue;
    bar(steel, 0.63, [s, -half, h], [s, half, h]);
    const sill = y + 6.8;
    bar(steel, 0.47, [s, -half, sill], [s, half, sill]);
    for (const e of sides) bar(steel, 0.46, [s, half * e, sill - 2.35], [s, e * 7.8, sill]);
    // At the tall portals the last bay is a shallow W.
    const levels = spans(sill, h, max(1, round((h - sill) / 8.5)));
    pairs(levels, (a, b) => {
      if (a > sill) bar(steel, 0.5, [s, -half, a], [s, half, a]);
      for (const e of sides) {
        if (b === h && levels.length > 2) {
          bar(dark, 0.42, [s, 0, b], [s, e * half / 2, a]);
          bar(dark, 0.42, [s, e * half / 2, a], [s, e * half, b]);
        } else bar(steel, 0.37, [s, e * half, a], [s, 0, b]);
      }
    });
  }
  for (const m of [-8, -4, 0, 4, 8]) run(girder, 0.65, cuts.filter((s) => s >= -488), m, -1.63);

  // Concrete piers with a round arch between two broad legs. The north
  // approach runs straight into the cutting above Howard Smith Wharves.
  // An arch is a ring of short beams, each as deep as the wall around it.
  const arch = (s, top, r, thick, n) => {
    const spring = top - thick - r, turn = Math.PI / n, reach = (r + thick) * Math.tan(turn / 2) + 0.05;
    const on = (a, d, l, v = 0) => [s + v, Math.cos(a) * d - Math.sin(a) * l, spring + Math.sin(a) * d + Math.cos(a) * l];
    for (const e of sides) bar(plaster, thick, [s, e * (r + thick / 2), 1], [s, e * (r + thick / 2), spring + 0.05]);
    for (let k = 0; k < n; k++) {
      const a = (k + 0.5) * turn, d = r + thick / 2;
      bar(plaster, thick, on(a, d, -reach), on(a, d, reach));
    }
    return { spring, turn, on };
  };
  const plaster = "#d9ccb8", cream = "#e8dcc8", stone = "#cbbda9";
  for (const i of [0, 7, 31, 38]) {
    const s = u(i), y = road(s), top = y - 3.2, major = i === 7 || i === 31;
    for (const e of sides) bar(dark, 2.3, [s, e * half, y - 3.4], [s, e * half, y - 1]);
    if (!major) {
      for (const e of sides) {
        const m = e * 9.15;
        for (const [color, w, low, high] of [[stone, 7.57, 1, 9.3], [cream, 6.64, 9.2, y - 10.4], [cream, 6.36, y - 10.5, top], [plaster, 6.58, y - 9.45, y - 9.17], [cream, 6.9, y - 5.8, top]]) bar(color, w, [s, m, low], [s, m, high]);
      }
      arch(s, top - 0.7, 4.6, 6, 8);
      bar(plaster, 6, [s, -9.6, top - 3.7], [s, 9.6, top - 3.7]);
      continue;
    }
    // The legs stand nearly a meter in front of the wall, on both sides, and
    // are deeper than wide, so each is two square beams side by side.
    for (const e of sides) {
      const m = e * 9.95;
      for (const [color, w, low, high] of [[stone, 7.5, 1, 9.6], [cream, 7.05, 9.5, 18], [cream, 6.8, 17.9, top - 4.9], [cream, 7.3, top - 5, top - 4.4], [cream, 6.5, top - 4.5, top - 1.9], [plaster, 6.9, top - 2.45, top - 2]]) {
        for (const v of sides) bar(color, w, [s + v * 0.95, m, low], [s + v * 0.95, m, high]);
      }
      // A cap of four thick edges, with the beam over the arch in the middle.
      for (const v of sides) {
        bar(cream, 2.05, [s + v * 3.58, m - 3.6, top - 1.025], [s + v * 3.58, m + 3.6, top - 1.025]);
        bar(cream, 2.05, [s - 4.55, m + v * 2.63, top - 1.025], [s + 4.55, m + v * 2.63, top - 1.025]);
      }
      // Light from the ground up the leg, and up the side of the arch behind it.
      flood(at(s, m), [7.2, 9.1, 0.7], 6, top, i === 31 ? "#ffd487" : blue, 0.61);
      flood(at(s, e * 6.2), [1.5, 7.6, 0.7], 6, top, i === 31 ? "#ffd487" : blue, 0.61);
    }
    const { spring, turn, on } = arch(s, top, 5.4, 7.2, 12);
    // Above the arch the light follows its curve in steps, all in one plane.
    for (const [m, wide, high] of [[0, 3.6, 5.2], [2.6, 1.6, 4.6], [4.05, 1.3, 3.3], [4.9, 0.4, 1.5]]) {
      for (const e of m ? sides : [0]) flood([at(s, e * m)[0], at(s)[1]], [wide, 7.2], spring + high, top, i === 31 ? "#ffd487" : blue, 0.33);
    }
    bar(plaster, 7.2, [s, -12.9, top - 3.61], [s, 12.9, top - 3.61]);
    for (const v of [-3.59, 3.59]) {
      bar(cream, 0.45, [s + v, -6.7, top - 2.1], [s + v, 6.7, top - 2.1]);
      for (let k = 0; k < 12; k++) bar(cream, 0.5, on((k + 0.5) * turn, 5.68, -0.78, v), on((k + 0.5) * turn, 5.68, 0.78, v));
      for (const e of sides) bar(cream, 0.5, [s + v, e * 5.68, 9], [s + v, e * 5.68, spring + 0.05]);
    }
  }
  // Warren trusses under the four longer approach spans, then plate girders
  // followed by shorter spans on the curve over Kangaroo Point.
  const supports = [...spans(0, -228, 4), ...spans(-228, -321.3, 3).slice(1), ...spans(-321.3, -439.3, 9).slice(1), -465, -488];
  pairs(supports, (a, b, k) => {
    const y = road(b), depth = k < 4 ? 6.5 : k < 7 ? 3 : 2.1;
    for (const e of sides) {
      const m = e * 9.1;
      beam(concrete, k < 7 ? 3 : 1.7, pos(b, m, -y + 4), pos(b, m, -depth));
      beam(k < 7 ? dark : concrete, 1.25, pos(a, m, -depth), pos(b, m, -depth));
      if (k < 4) pairs(spans(a, b, 8), (p, q, j) => {
        beam(dark, 0.54, pos(p, m, j % 2 ? -1.7 : -depth), pos(q, m, j % 2 ? -depth : -1.7));
        beam(dark, 0.42, pos(q, m, -depth), pos(q, m, -1.7));
      });
    }
    beam(concrete, 1.65, pos(b, -11, -depth - 0.84), pos(b, 11, -depth - 0.84));
  });
}

// Replace the narrow cycling line with a deck as wide as the crossing.
// Individual landing heights meet the terrain or the next raised path.
function walkway(f, width, line, kind, a = line[0], b = line.at(-1)) {
  let i = deckIndex(a, b);
  if (i < 0) i = deckIndex(line[0], line.at(-1));
  if (i < 0) throw Error("Check the ends of " + f.spec.name);
  const pts = lineOf(scene.decks[i]);
  // Only take away posts on this path, leaving the expressway below it.
  scene.posts = scene.posts.filter((p) => !pts.slice(1).some((q, j) => {
    const { local, length } = frame(pts[j], q), [s, m] = local(p);
    return abs(m) < 0.75 && s >= -0.5 && s <= length + 0.5 && abs(p[2] - (pts[j][2] + (q[2] - pts[j][2]) * s / length)) < 2;
  }));
  deck(width, line, kind, "#d9d7ca", i);
  pairs(line, (a, b) => {
    const { bar, length } = frame(a, b);
    for (const side of sides) bar(light, 0.48, [0, side * width * 0.48, a[2] - 0.5], [length, side * width * 0.48, b[2] - 0.5]);
  });
}

// A narrow A at the wider end of the two paths. The unequal fans run
// 90 m back towards the gardens and 183 m out towards Scott Street.
function kangaroo() {
  const f = crossing("kangaroo-point-bridge", -85, 400, 70), { spec, length, at, bar } = f;
  const mast = f.local(point(spec.towers[0].at))[0], white = spec.towerColor;
  const levels = [[0, 13.7], [50, 17.1], [mast, 19.7], [155, 21.1], [215, 21.5], [length, 21.6], [310, 21.6]];
  const h = (s) => along(levels, s);
  // The first bend passes above both lanes of the Botanic Gardens Riverwalk.
  const path = [land([365,-721]),[421,-731,12.1],[468,-751,12.8],[484,-757,13.1],[500,-755,13.35],
    ...levels.map(([s, y]) => at(s, 0, y)), [1030,-365,21.6],[1043,-360,21.5],[1065,-356,21.2],land([1170,-359])];
  walkway(f, 9.8, path, "shared", [365,-721], [1170,-368]);
  // The rounded bays and their railings are part of the mast in brisbane-riverside.mjs.
  // The bays are paved floors. Keep the main path as a single road.
  scene.floors ??= [];
  for (const side of sides) for (const [offset, width, reach] of [[7.1, 5, 7.9], [10.7, 3.4, 6.1], [13.2, 2.7, 3.2]]) {
    const bay = [width, ...sides.flatMap((e) => {
      const s = mast + e * reach, [x, y] = at(s, side * offset);
      return [tenth(x), tenth(y), tenth(2 * h(s))];
    })];
    if (!scene.floors.some((row) => row.length === bay.length && row.every((v, i) => v === bay[i]))) scene.floors.push(bay);
  }
  for (const s of [0, length, 305]) {
    const y = h(s);
    bar(concrete, 3, [s, 0, 2.6], [s, 0, y - 3]);
    bar(concrete, 4.6, [s, 0, 3], [s, 0, 6.4]);
    for (const e of sides) bar(white, 1.45, [s, 0, y - 5.5], [s, e * 4.7, y - 0.9]);
    // Light both faces of the V below the deck.
    const color = s === length ? "#8852ff" : "#366aff";
    flood(at(s), 2.5, 8.2, y - 3, color, 0.41);
    for (const face of sides) {
      lamps(range(6).map((i) => {
        const t = (i - 3) / 3;
        return at(s + face * 0.86, 4.7 * t, y - 5.5 + abs(t) * 4.6);
      }), 4.3, color);
    }
  }
  for (const side of sides) {
    const edge = spans(0, 310, 75).filter((s) => abs(s - mast) > 8);
    lamps(edge.map((s) => at(s, side * 5.05, h(s) - 0.45)), 2.65, "#839bd2");
  }
  for (const side of sides) {
    // Each plane of stays meets a leg on its own face of the mast.
    // The short back span has much steeper stays, tied down toward the gardens.
    for (const end of [0, length]) for (let i = 0; i < spec.stays; i++) {
      const t = i / (spec.stays - 1), dir = Math.sign(end - mast);
      const s = mast + dir * (22 + (abs(end - mast) - 22) * t);
      const z = spec.attach[0] + t * (spec.attach[1] - spec.attach[0]);
      const r = 1.72 - 1.24 * (z - spec.meet) / (spec.towers[0].top - 0.46 - spec.meet);
      bar(spec.color, 2 * spec.cableThickness, [s, side * 4.85, h(s) - 0.2], [mast + dir*r, side*r, z]);
    }
    pairs(levels, ([a, y], [b, z]) => {
      bar("#45555d", 0.8, [a, side * 3.9, y - 0.84], [b, side * 3.9, z - 0.84]);
      bar("#b99351", 0.23, [a, side * 2.53, y + 3.6], [b, side * 2.53, z + 3.6]);
    });
  }
  // The silver roof sits between two yellow edges. The ends follow the
  // rise of the footway, without changing the walkable deck or its piers.
  for (const x of [-2, -1.2, -0.4, 0.4, 1.2, 2]) {
    pairs(levels, ([a, y], [b, z]) => bar("#d7dad7", 0.8, [a, x, y + 3.48], [b, x, z + 3.48]));
  }
  for (const s of spans(0, 310, 21)) {
    bar(light, 0.28, [s, -4.7, h(s)], [s, -4.7, h(s) + 3.6]);
    bar(light, 0.33, [s, -4.7, h(s) + 3.6], [s, 3, h(s) + 3.6]);
  }
}

// From South Bank to the city. The head of the leaning mast is tied back
// to a shallow arch, with the long fan on the other side.
function bonner() {
  const f = crossing("neville-bonner-bridge", 0, 355), { spec, at, bar, length } = f;
  const white = spec.towerColor, mast = 135.5, high = spec.towers[0].top;
  const line = [[0,12.4],[35,14.2],[70,15.8],[mast,18.5],[205,20.4],[length,22.7],[315,23.1],[346.3,21.45]];
  const h = (s) => along(line, s), start = [-1538,-1352,12.4], end = [-883.5,-1130.5,21.45];
  walkway(f, spec.width, [end, ...line.slice(1,-1).toReversed().map(([s,y]) => at(s, 0, y)), start], "walk");
  // Level 4 through the hotel, then across William Street to the pavement
  // (OpenStreetMap ways 1323984935 and 1313149144). Keep the bridge's own
  // endpoints so the next road pass can still identify it.
  // Follow the bridge bearing to the first bend so both edges meet.
  deck(spec.width, [end, [-880.5,-1129.5,21.45], [-838,-1085.4,21.45], [-810.4,-1057.6,21.45], [-710.8,-970.8,22], land([-702.8,-963.8])], "walk", "#d9d7ca");
  const ramp = deckIndex(start, [-1561,-1449]);
  if (ramp >= 0) deck(3.5, [start, [-1557,-1404,11.2], land([-1561,-1449])], "walk", light, ramp);
  bar(concrete, 9.5, [mast, 0, 3], [mast, 0, 8.1]);
  for (const s of [0,length]) bar(concrete, 3.7, [s, 0, 2.8], [s, 0, h(s) - 0.39]);
  // The ribs land outside the path. They share a bearing across the pier.
  bar(concrete, 1.76, [0, -4.85, 10.66], [0, 4.85, 10.66]);
  bar(white, 1.2, [0, -4.12, 11.45], [0, 4.12, 11.45]);
  for (const side of sides) {
    const z = side * 4.1, crown = [68, side * 1.2, 38.5], top = [mast + 37, side * 0.55, high];
    const arch = [[0,z,10.8],[61,side * 1.65,36.5],crown,[75,side * 1.65,36.3],[mast,z,8.3]];
    pairs(arch, (a,b) => bar(white, 1.7, a,b));
    const base = [mast,z,7.5], knee = [mast + 12,z,31.7];
    bar(white, 2.3, base, knee);
    bar(white, 1.65, knee, top);
    bar(wire, 0.33, crown, top);
    for (const s of [27, 47, 67, 87, 107]) bar(wire, 0.21, crown, [s, side * 2.75, h(s)]);
    for (const s of spans(mast + 24, length - 8, 5)) bar(spec.color, 0.27, top, [s, side * 2.75, h(s)]);
  }
}

function goodwill() {
  const f = crossing("goodwill-bridge", -240, 340, 82), { at, bar, length, spec } = f;
  const line = [land([-710,-2903]),[-665,-2882,14.55],[-588,-2834,15.9],[-569,-2823,16.25],[-544,-2804,16.6],[-514,-2775,17.1],[-498,-2757,17.5],[-483,-2737,18],at(0,0,18.4),at(length,0,18.4),[-322,-2472,18.1],[-214,-2378,15.5],[-162,-2333,13.4],[-97,-2276,10.9],[-84,-2251,10.35],land([-79,-2211])];
  walkway(f, spec.width, line, "shared");
  for (const i of [1,2,4,6,8,11,12,13]) {
    const [x,y,z] = line[i];
    beam(concrete, 2, [x,y,3], [x,y,z - 0.38]);
  }
  bar(light, 1.22, [0,-4.02,17.63], [0,4.02,17.63]);
  bar(concrete, 11, [length,0,2], [length,0,6.8]);
  // Kept plain, because the design may still be protected: two arches, one mast and straight ropes.
  const head = [length,4.8,35];
  bar(light, 1.9, [length,4.8,5.7], head);
  for (const e of sides) {
    const foot = e * 3.65, n = 14;
    const arch = range(n).map((j) => {
      const t = j / n, k = 4 * t * (1 - t);
      return [length * t, foot + (e > 0 ? 0.3 : 4.2) * k, 18.4 + 14 * k];
    });
    pairs(arch,(a,b) => bar(light, 1.05, a,b));
    for (let j = 2; j < n - 1; j += 2) bar(wire, 0.21, arch[j], [arch[j][0], e * 3.2, 18.3]);
    bar(light, 1.55, [length,foot,6], [length,foot,18.4]);
    for (const s of [length - 16,length + 16]) bar(wire, 0.21, [s,foot,18.3], head);
  }
}

function kurilpa() {
  const f = crossing("kurilpa-bridge", -60, 330, 95), { at, bar, spec, length } = f;
  const i = deckIndex([-2360,-142],[-1802,100]);
  if (i < 0) throw Error("Check Kurilpa's ramp");
  const original = lineOf(scene.decks[i]), turn = original.findIndex(([x,y]) => x === -2368 && y === -164);
  if (turn < 0) throw Error("Check Kurilpa's turn");
  const ramp = original.slice(0, turn + 1), dist = [0];
  pairs(ramp, (a,b) => dist.push(dist.at(-1) + frame(a,b).length));
  const line = ramp.map(([x,y],j) => [x,y,7.6 + 5.4 * dist[j] / dist.at(-1)]);
  const heights = [[0,13],[58,16.8],[108,19],[155,21.8],[186,24.1],[length,24.5]];
  const h = (s) => along(heights,s);
  line.push(...heights.slice(1).map(([s,y]) => at(s,0,y)),[-1881,22,23.5],[-1825,74,20.9],[-1802,100,19.8]);
  line[0] = land(line[0]);
  line[line.length-1] = land(line.at(-1));
  walkway(f, 6.5, line, "shared");
  for (let j = 3; j < ramp.length; j += 3) {
    const [x,y,z] = line[j];
    beam(concrete, 1.4, [x,y,3], [x,y,z - 0.36]);
  }
  for (const s of [58,186]) {
    bar(concrete, 7.4, [s,0,3], [s,0,6.4]);
    bar(concrete, 3, [s,0,5], [s,0,h(s) - 1.5]);
    bar(shade, 1.6, [s,-5,h(s) - 1.25], [s,5,h(s) - 1.25]);
  }
  // Kept plain, because the design may still be protected: leaning masts, each with two straight ropes to the deck.
  const rows = [[25,-13,18],[58,-15,28],[58,12,27],[84,-3,18],[108,6,17],[135,-5,18],[160,4,18],[186,-12,27],[186,14,27],[213,9,17]];
  for (const side of sides) for (const [s,lean,rise] of rows) {
    const m = side * 4.2, top = [s + lean, side * 5.4, h(s) + rise];
    bar(spec.towerColor, rise > 20 ? 0.85 : 0.56, [s,m,h(s) - 0.9], top);
    for (const e of sides) {
      const a = max(0,min(length,s + e * 25));
      bar(wire, 0.18, top, [a,side * 3.24,h(a) - 0.25]);
    }
  }
}

// A road and its paths follow the same grade. Keep the end nodes where
// they meet the rest of the road network, and keep the original deck ID.
function roadBy(a, b, width, path, line, tint) {
  let i = deckIndex(a, b);
  if (i < 0) i = deckIndex(line[0], line.at(-1));
  if (i < 0) throw Error("Check the road at " + a);
  const original = scene.decks[i], old = lineOf(original);
  scene.posts = scene.posts.filter((p) => p[4] !== original[0] || !old.slice(1).some((q, j) => {
    const { local, length } = frame(old[j], q), [s, m] = local(p);
    return s > -1 && s < length + 1 && abs(m) < 0.9;
  }));
  deck(width, line, path, tint, i);
}
function graded(f, grades) {
  const h = (s) => along(grades, s);
  const line = (m, up = 0) => grades.map(([s,y]) => f.at(s, m, y + up));
  const run = (color, width, m, up) => pairs(line(m,up), (a,b) => beam(color,width,a,b));
  return { ...f, h, line, run };
}

// The two haunched box girder bridges and the pair carrying the motorway.
// Deeper at each pier, shallow over the channel. Keep the girder tops just
// inside the underside of the map's road.
function girders(f, spans, mid, half, deep, tint) {
  const { h, bar } = f;
  pairs(spans,(a,b,j) => {
    const n = b - a > 100 ? 6 : 4, depth = (t) => 1.75 + (deep - 1.75) * Math.max(j ? (1 - t) ** 3.6 : 0, j < spans.length - 2 ? t ** 3.6 : 0);
    const rib = (s,m,t,y) => [s,m,h(s) - (depth(t) - y)];
    for (const e of sides) {
      const m = mid + e * half;
      pairs(range(n), (i,k) => {
        const x = a + (b - a) * i / n, z = a + (b - a) * k / n;
        for (let y = 0.95; y < depth(i < n / 2 ? i / n : k / n); y += 1.68) {
          bar(tint, 1.92, rib(x,m,i / n,min(y,depth(i / n) - 1.17)), rib(z,m,k / n,min(y,depth(k / n) - 1.17)));
        }
      });
    }
  });
  for (const s of spans.slice(1,-1)) {
    const y = h(s) - deep + 0.6;
    bar(tint, 5.3, [s,mid,2.5], [s,mid,max(5.5,y)]);
    bar(tint, 4.35, [s,mid-half-0.8,y-1.3], [s,mid+half+0.8,y-1.3]);
    bar("#bfb8a9", 5.9, [s,mid-half,4.1], [s,mid+half,4.1]);
  }
}

// Victoria Bridge. The OSM cycleway follows the downstream side of the
// busway. The two other paths and the busway need their own decks.
function victoria() {
  // Continue the city landing over the slope of the riverbank. The
  // expressway runs under the first span at 16.3 m above the map datum.
  const f = strip(frame([-1283,-580],[-1836,-915]),-23,330,25), L = f.length;
  const bridge = graded(f, [[-23,land(f.at(-23))[2]],[0,20.95],[18,22.75],[39,22.85],[88,21.7],[150,20.8],[230,18.4],[284,15.09],[L,land([-1836,-915])[2]]]);
  const { line, run, at } = bridge;
  const path = line(10,0.15);
  path[0] = land(path[0]);
  path[path.length-1] = land([-1828,-932]);
  roadBy([-1267,-595],[-1828,-932],3.05,"cycle",path,light);
  const bus = deckIndex([-1283,-580],[-1836,-915]);
  deck(12.4,line(0),"",light,bus < 0 ? undefined : bus);
  const walk = line(7.2,0.14);
  const previous = deckIndex(at(0,7.2),walk.at(-1));
  walk[0] = land(walk[0]);
  walk[walk.length-1] = land(walk.at(-1));
  deck(3.1,walk,"walk",light,previous < 0 ? undefined : previous);
  const shared = line(-9,0.14), old = deckIndex([-1296,-568],[-1844,-894]);
  shared[0] = land(shared[0]);
  shared[shared.length-1] = land([-1844,-894]);
  deck(4.5,shared,"shared",light,old < 0 ? undefined : old);
  girders(bridge,[0,88,230,L],0,4.2,6.1,"#d9d5ca");
  run("#c4bca8",1,6.65,-0.93);
  run("#c4bca8",1,-6.65,-0.93);
  // Broad bands of light on the outer girders, below the paths.
  for (const side of sides) {
    const cool = [], warm = [];
    for (let band = 0; band < 7; band++) {
      const row = band % 2 ? warm : cool;
      for (let i = 0; i < 11; i++) {
        const s = 39 + 35 * (band + (i + 0.5) / 11);
        row.push(at(s, side * 7.22, bridge.h(s) - 0.95));
      }
    }
    lamps(cool, 6, blue);
    lamps(warm, 6, gold);
  }
  drawn.add("Victoria Bridge");
}

function captainCook() {
  const f = strip(frame([-310.5,-2100],[321,-3018.5]),0,563,24);
  const bridge = graded(f,[[0,14.5],[64,15.6],[112,17.1],[186,19.4],[276,21.7],[369,23.6],[446,24.3],[504,24.6],[f.length,24.4]]);
  for (const e of sides) {
    const m = e * 7.84, [a,b] = e > 0 ? [[-299,-2092],[331,-3012]] : [[311,-3025],[-322,-2108]];
    // The two 4-lane ways have a slight bend at the south abutment.
    const bend = e > 0 ? [260,-2899] : [237,-2915];
    const start = e > 0 ? a : b, end = e > 0 ? b : a;
    const controls = [start,bend,end].map((p) => f.local(p));
    const road = bridge.line(m).map((p) => {
      const [s] = f.local(p);
      return f.at(s,along(controls,s),p[2]);
    });
    const u = f.local(bend)[0];
    road.splice(road.length-2,1,[...bend,bridge.h(u)]);
    if (e < 0) road.reverse();
    road[0] = [...a,e > 0 ? 14.7 : 24.25];
    road[road.length-1] = [...b,e > 0 ? 24.6 : 14.3];
    roadBy(a,b,15.2,"",road,"#dfd9ce");
    girders(bridge,[0,64,112,186,369,446,504,f.length],m,4.8,5.45,"#ddd6cb");
    bridge.run(light,0.83,e * 15.66,-0.75);
  }
  drawn.add("Captain Cook Bridge");
}

function goBetween() {
  const f = strip(frame([-3134.5,-404],[-3477,30.5]));
  const bridge = graded(f,[[0,9.7],[35,11.45],[79,13.7],[137,15.35],[196,14.25],[242,10.7],[f.length,6.45]]);
  for (const e of sides) {
    const m = e * 4.7, [a,b] = e > 0 ? [[-3142,-410],[-3484,24]] : [[-3470,37],[-3127,-398]];
    const road = bridge.line(m);
    if (e < 0) road.reverse();
    road[0] = land(a);
    road[road.length-1] = land(b);
    roadBy(a,b,8.2,"",road,light);
    const walk = bridge.line(e*11.3,0.17);
    walk[0] = land(walk[0]);
    walk[walk.length-1] = land(walk.at(-1));
    deck(3.9,walk,e > 0 ? "cycle" : "walk",light);
    girders(bridge,[0,79,196,f.length],m,3.2,5.7,light);
    bridge.run("#5284a2",0.65,e * 13.2,-0.5);
    bridge.run(light,0.85,e * 12.7,-1.2);
  }
  drawn.add("Go Between Bridge");
}

// Each open arch has two concrete-clad steel ribs. The four projecting
// cutwaters on the OSM outline fix their position independently of the road.
function williamJolly() {
  const f = strip(frame([-2702,333],[-2623,-165]),0,264,25);
  const road = graded(f, [[0,20.9],[23,20.2],[80,19.6],[150,19.2],[190,18.45],[224.5,16.55],[f.length,14.25]]);
  const { h, bar, line } = road, arch = read("bridges/william-jolly-bridge-north");
  const rose = arch.color, pale = "#edd9c8", dark = "#ad8c7e";
  roadBy([-2702,333],[-2623,-165],13.15,"",line(0),rose);
  for (const e of sides) {
    const path = line(e * 9.98,0.14), previous = deckIndex(e > 0 ? [-2695,402] : [-2733,402],e > 0 ? [-2453,-508] : [-2484,-526]);
    // Both raised paths follow the turn onto Grey Street. From the end
    // of each mapped way the remaining few meters join the approaches.
    if (e > 0) {
      path.unshift(land([-2695,402]),[-2691,366,21.15]);
      path.push([-2591,-246,14.6],[-2580,-281,15.35],[-2565,-312,16.02],[-2536,-361,16.17],[-2500,-423,15.26],land([-2453,-508]));
    } else {
      // Meet the two marked crossings on either side of the traffic island.
      path.unshift(land([-2751,436]),[-2742,409,22.94],[-2737,397,23.23],[-2731,381,23.36],[-2728,372,22.90],[-2723,361,22.1]);
      path.push([-2624,-254,14.78],[-2612,-293,15.51],[-2594,-329,16.17],[-2566,-378,16.17],[-2529,-436,15.46],land([-2484,-526]));
    }
    deck(2.44,path,"walk",pale,previous < 0 ? undefined : previous);
    road.run(rose,0.89,e * 10.71,-0.68);
    road.run(pale,0.28,e * 11.1,1.3);
  }
  const spans = [7.15,79.55,152.1,224.5];
  for (const s of spans) {
    for (const e of sides) bar(rose,5.54,[s,e * 8.51,3.72],[s,e * 8.51,6.62]);
    for (const e of sides) {
      const m = e * 8.5;
      bar(rose,4.95,[s,m,4.2],[s,m,h(s) - 1.4]);
      bar(rose,3.7,[s,e * 10.8,4.2],[s,e * 10.8,h(s) - 0.55]);
      bar(pale,2,[s,e * 12.2,6.5],[s,e * 12.2,h(s) + 1.1]);
      bar(pale,2.4,[s,e * 12.2,h(s) + 0.94],[s,e * 12.2,h(s) + 1.45]);
      for (const a of sides) bar(rose,0.52,[s+a*1.32,e*11.38,h(s)],[s+a*1.32,e*11.38,h(s)+2.65]);
      bar(pale,0.62,[s-1.55,e*11.38,h(s)+2.65],[s+1.55,e*11.38,h(s)+2.65]);
    }
  }
  pairs(spans, (a,b) => {
    for (const e of sides) {
      const pos = (i) => {
        const t = i / 20, s = a + (b - a) * t, step = 4 * t * (1 - t);
        return [s,e * 8.1,6.3 + (h(s) - 0.2) * step];
      };
      pairs(range(20), (i,j) => {
        const p = pos(i),q = pos(j);
        // Extend segments over the joint so the open ends of the square beams disappear.
        bar(rose,2.1,p.map((n,k) => n+0.036*(n-q[k])),q.map((n,k) => n+0.036*(n-p[k])));
        bar(pale,0.43,[p[0],e*9.1,p[2]+0.7],[q[0],e*9.1,q[2]+0.7]);
      });
      for (let i = 5; i <= 15; i += 2) {
        const [s,m,z] = pos(i);
        if (z > h(s) + 0.35) bar(pale,0.62,[s,m,h(s)-0.83],[s,m,z]);
      }
    }
    for (const s of [a + 4, a + 10, b - 10, b - 4]) bar(dark,1.35,[s,-10.8,h(s)-1.4],[s,10.8,h(s)-1.4]);
  });
  drawn.add(arch.name);
}

// The track renderer provides both rail beds. Heights follow the two track
// profiles in rails.json. Leave room for the overhead wires and moving trains.
function merivale() {
  const f = crossing("merivale-bridge"), { spec, bar, length } = f;
  const deck = (s) => along([[0,16.35],[50,14.7],[96,13.9],[length,14.2]],s);
  for (const e of sides) {
    const foot = e * 6.1, n = 32;
    const rib = (i) => {
      const t = i / n, s = t * length, arch = 4 * t * (1 - t);
      return [s,foot - e * 4.7 * arch,deck(s) - 1 + 21 * arch];
    };
    pairs(range(n),(i,j) => bar(spec.color,1.68,rib(i),rib(j)));
    for (let i = 4; i <= 28; i += 2) {
      const [s] = rib(i);
      for (const k of [-5,5]) {
        const j = i + k;
        if (j >= 0 && j <= n) bar("#949ea3",0.18,rib(i),[length * j / n,e * 5.3,deck(length * j / n) - 0.6]);
      }
      if (e > 0) bar("#c7d3d7",1,[s,-5.75,deck(s) - 1.72],[s,5.75,deck(s) - 1.72]);
    }
    pairs([0,50,96,length],(a,b) => bar("#728289",1.95,[a,e * 5.12,deck(a) - 0.87],[b,e * 5.12,deck(b) - 0.87]));
    for (const s of [0,length]) {
      bar(concrete,4.9,[s,e * 4.9,2],[s,e * 4.9,deck(s) - 1.55]);
      bar(concrete,4.2,[s,0,deck(s)-3.42],[s,e*5.8,deck(s)-3.42]);
    }
  }
}

function albert() {
  const { length,bar } = strip(frame([-10939,-8424],[-10791,-8031.5]),0,212,9);
  const h = (s) => along([[0,21.9],[23,21.9],[92,22.8],[163,25],[length,25.4]],s);
  const steel = "#9ea6a7", silver = "#c7caca", stone = "#a47e69";
  for (const s of [0,length / 2,length]) {
    bar(stone,5.76,[s,-5.8,4.1],[s,5.8,4.1]);
    bar(stone,4.8,[s,-5.8,h(s) - 4.1],[s,5.8,h(s) - 4.1]);
    for (const m of [-3.7,0,3.7]) bar(stone,4.62,[s,m,4],[s,m,h(s) - 2]);
    bar("#c5a78f",5.5,[s,-6.2,h(s)-4.33],[s,6.2,h(s)-4.33]);
  }
  for (const a of [0,length / 2]) {
    const b = a + length / 2;
    const panels = spans(a,b,12);
    for (const m of [-5.34,5.34]) {
      pairs(panels,(s,t) => {
        for (const y of [-1.12,10.6]) bar(steel,0.9,[s,m,h(s)+y],[t,m,h(t)+y]);
        bar(silver,0.49,[s,m,h(s)-1],[t,m,h(t)+10.6]);
        bar(steel,0.48,[s,m,h(s)+10.6],[t,m,h(t)-1]);
        bar(steel,0.38,[s,m,h(s)+10.6],[t,-m,h(t)+10.6]);
      });
      for (const s of panels) bar(steel,0.71,[s,m,h(s)-0.98],[s,m,h(s)+10.6]);
    }
    for (const s of panels) {
      for (const y of [-1.63,10.6]) bar(steel,0.68,[s,-5.34,h(s)+y],[s,5.34,h(s)+y]);
    }
  }
  drawn.add("Albert Bridge");
}

function eleanor() {
  const f = crossing("eleanor-schonell-bridge",-42,485,24), { spec,bar } = f;
  const road = graded(f,[[-33.5,22.5],[0,23.25],[106.7,23.1],[200,22.7],[306.5,21.65],[395,19.1],[484,14.65]]);
  const { h, line } = road;
  for (const e of sides) {
    const path = line(e * 7.35,0.14);
    const [a,b] = e > 0 ? [[-940,-6466],[-1970,-6395]] : [[-1969,-6366],[-936,-6440]];
    if (e < 0) path.reverse();
    path[0] = land(a);
    path[path.length-1] = land(b);
    roadBy(a,b,3.85,e > 0 ? "cycle" : "walk",path,"#c2b7a7");
    road.run(shade,1.25,e * 5,-1.2);
  }
  const bus = line(0);
  bus[0] = land(bus[0]);
  bus[bus.length-1] = land(bus.at(-1));
  deck(9,bus,"","#a8a8a1");
  for (const s of [0,106.7,306.5,413,455]) {
    const major = s > 10 && s < 400;
    bar(concrete,major ? 4.1 : 2.5,[s,-6.1,h(s)-3],[s,6.1,h(s)-3]);
    bar("#b6aa97",major ? 5.35 : 3.2,[s,-7.1,4.55],[s,7.1,4.55]);
    for (const e of sides) {
      const m = e * 5.4;
      bar(spec.towerColor,major ? 3.01 : 2.2,[s,m,2],[s,m,h(s)-1.8]);
      if (!major) continue;
      const top = spec.towers[0].top;
      bar(spec.towerColor,2.64,[s,m,h(s)-2],[s,m,top]);
      bar("#e3d8c7",2.7,[s-1.39,m,top-1.26],[s+1.39,m,top-1.26]);
      for (let i = 0; i < spec.stays; i++) for (const side of sides) {
        const t = i / (spec.stays - 1), distance = s + side * (22 + 72 * t);
        bar(spec.color,0.42,[s,m,31.5 + t * 31],[distance,m,h(distance)-0.5]);
      }
    }
  }
}

// The crossing at Newstead Park has one rib farther out than the other.
// The upriver arch crosses the path to meet its partner above the deck.
function breakfast() {
  const f = crossing("breakfast-creek-bridge",-24,90), { spec,at,bar,length } = f;
  const profile = [[0,8.65],[39,9.76],[68,9.49],[length,9.08]];
  const h = (s) => along(profile,s);
  const path = profile.map(([s,y]) => at(s,0,y)).reverse();
  path.push([3314,6055,8.39],[3304,6047,8.22],land([3293,6039]));
  walkway(f,6,path,"shared",[3472,6111],[3293,6039]);
  for (const side of sides) {
    const rib = range(28).map((i) => {
      const t = i / 28, k = 4 * t * (1-t), m = side * 3.75 + (side > 0 ? -6.7 : 0.35) * k;
      return [t * length,m,8.35 + t * 0.44 + k * 14.7];
    });
    pairs(rib,(a,b) => bar(spec.color,0.91,a,b));
    for (let i = 4; i <= 24; i += 4) for (const e of sides) {
      const [s] = rib[i + 2 * e];
      bar("#85837b",0.15,rib[i],[s,side * 2.94,h(s)-0.11]);
    }
    for (const s of [0,length]) bar(concrete,1.92,[s,side * 3.13,2.5],[s,side * 3.13,h(s)-0.48]);
  }
  // Lores Bonney Riverwalk is the continuation of the raised path east.
  const walk = [[3472,6111,9.08],[3484,6113,9.05],[3530,6102,8.92],[3572,6098,8.78],[3608,6099,8.6],[3642,6105,8.4],[3680,6115,8.16],[3705,6124,8.04],[3741,6148,7.85],[3794,6197,7.58],[3822,6225,7.37]];
  strip(frame(walk[0], walk.at(-1)),0,198,32);
  deck(6,walk,"shared",light);
  for (const [x,y,z] of walk.slice(2,-1)) beam(concrete,1.25,[x,y,3],[x,y,z-0.4]);
  bar(concrete,1.55,[length,-4,7.7],[length,4,7.7]);
  // Separate road bridge immediately upstream, flanked by footpaths.
  const r = strip(frame([3230.5,6064],[3325.5,6169]),0,72,17);
  const road = graded(r,[[0,7.85],[24,8.9],[48,9.2],[r.length,9.05]]);
  for (const e of sides) {
    const line = road.line(e * 4.64);
    const [a,b] = e > 0 ? [[3223,6066],[3316,6173]] : [[3335,6165],[3238,6062]];
    if (e < 0) line.reverse();
    line[0] = [...a,e > 0 ? 7.85 : 8.95];
    line[line.length-1] = [...b,e > 0 ? 9.15 : 7.85];
    roadBy(a,b,8.1,"",line,concrete);
    const path = road.line(e*10.1,0.13);
    path[0] = land(path[0]);
    path[path.length-1] = land(path.at(-1));
    deck(2.8,path,"walk",concrete);
    road.run("#b7b2a3",0.9,e * 10.6,-0.75);
    for (const s of [10,34,59]) {
      r.bar(concrete,1.78,[s,e * 6,2],[s,e * 6,road.h(s)-1]);
      r.bar(concrete,1.5,[s,0,road.h(s)-1.8],[s,e * 10.65,road.h(s)-1.8]);
    }
  }
  drawn.add("Breakfast Creek Road");
}

// A suspension model has a road profile for the renderer to carry its
// highway. Put the separate OSM footway on the west, outside the lattice.
function taylor() {
  const model = read("models/walter-taylor-bridge");
  if (!scene.models?.some((m) => m.id === model.building)) throw Error("Add the Walter Taylor model first.");
  const line = model.road.along.map(([lat,lon,h]) => [...point([lat,lon]),h]);
  const f = frame(line[0], line.at(-1)), walk = line.map((q) => f.at(f.local(q)[0],5.32,q[2]+0.15));
  const start = [-11025,-8481], end = [-10878,-7971];
  line[0] = [...start,20];
  line[line.length-1] = [...end,17.9];
  roadBy(start,end,7.5,"",line,"#656d68");
  walk[0] = land(walk[0]);
  walk[walk.length-1] = land(walk.at(-1));
  deck(2.06,walk,"walk","#a29d92");
  // The Indooroopilly Riverwalk goes below the northern anchorage and
  // continues under the railway bridges. Keep its slope below the trusses.
  const under = [land([-11036,-7936.5]),[-11019,-7945,10.95],[-11008,-7960,11.5],[-10992,-7992,12.1],
    [-10987,-7998,12.24],[-10966,-8010,12.7],[-10944,-8019,13.05],[-10894,-8038,13.25],
    [-10843,-8057.5,13.6],[-10792,-8077,14.05],[-10742,-8096,14.85],[-10720,-8105,15.35],
    [-10702,-8108,15.89],[-10691,-8107,16.2],[-10673,-8100,16.65],[-10653,-8078,17.3],
    [-10647,-8063,17.6],land([-10639,-8015])];
  roadBy([-11041,-7934],under.at(-1),5,"shared",under,"#9c9c91");
  for (const i of [2,4,6,7,8,9,10,12,14,16]) {
    const [x,y,h] = under[i];
    beam(concrete,1.25,[x,y,3],[x,y,h-0.36]);
  }
  drawn.add(model.name);
}

// Sir Leo Hielscher Bridges. The station is measured north from the
// Murarrie abutment. Engineers Australia, Engineering Queensland News
// 1/2010, p. 15 gives 376 + 130 + 260 + 130 + 731 m, 55 m clearance.
// Fit the last few meters to the OSM junctions. The vertical curves,
// approach bays, thicknesses and twin pier walls are estimates.
function gateway() {
  const north = [[14791,4102], [13518,6664], [13337,7029]];
  const south = [[13427,7075], [14524,4865], [14876,4154], [14881,4146]];
  const path = [[13451,7086], [14906,4159]];
  const { local, at, bar, length } = strip(frame(north[0], north.at(-1)), -5, 1640, 70);
  const piers = [506,766], crown = 636, stone = "#cfcbc2";
  const river = spans(376,896,16), sections = [0,120,300,...river,975,1150,1300,length];
  // Map water is at 5 m. Leave 55 m below the 5 m box at midspan.
  const curve = (s) => 65 - 0.000084 * (s - crown) ** 2;
  function grade(first, last) {
    const values = [[0,first],[300,curve(300)],...river.map((s) => [s,curve(s)]),
      [975,curve(975)],[1300,36],[length,last]];
    return (s) => along(values,s);
  }
  const west = grade(36,16.2), east = grade(34.95,13.05);
  const walk = (s) => east(s) - along([[0,1.25],[120,0],[1150,0],[length,4.8]],s);
  // Split at the original way ends, so the six lanes each way, their
  // traffic direction and the ramps at Eagle Farm all keep their IDs.
  function raise(nodes, h, shared = false) {
    pairs(nodes, (a,b) => {
      const [x,u] = local(a), [y,v] = local(b);
      const line = sections.filter((s) => s > min(x,y) + 1 && s < max(x,y) - 1)
        .sort((s,t) => (s - t) * (y - x)).map((s) => at(s, shared ? -64.35 : u + (v - u) * (s - x) / (y - x), h(s)));
      roadBy(a,b,shared ? 3.7 : 22.5,shared ? "shared" : null,[[...a,h(x)],...line,[...b,h(y)]],stone);
    });
  }
  raise(north,west);
  raise(south,east);
  raise(path,walk,true);
  const approach = [spans(0,376,8),spans(896,length,16)];
  for (const [m,h] of [[0,west],[-50.3,east]]) {
    // Twin boxes over land. Each pier has a transverse cap.
    for (const bays of approach) {
      const breaks = sections.filter((s) => s >= bays[0] && s <= bays.at(-1));
      pairs(breaks,(a,b) => {
        for (const e of sides) bar(stone,3.8,[a,m+e*4,h(a)-2.7],[b,m+e*4,h(b)-2.7]);
      });
      for (const s of bays) {
        if (s === 0 || s === length) continue;
        const top = h(s) - 3.9;
        bar(concrete,3.5,[s,m-7,top-1],[s,m+7,top-1]);
        bar(stone,5.3,[s,m,2],[s,m,top-1]);
      }
    }
    // One deepening box over the river. Keep the soffit continuous
    // from each side span over its double wall and out to midspan.
    const depth = (s) => 5 + 10 * (1 - min(...piers.map((x) => abs(x - s))) / 130) ** 2;
    pairs(river,(a,b) => {
      const tiers = Math.ceil((max(depth(a),depth(b)) - 5) / 4.35);
      for (const u of [-4.45,0,4.45]) {
        const edge = (s,t) => [s,m+u,h(s)-2.75-t*(depth(s)-5)];
        for (const t of spans(0,1,tiers)) bar(stone,4.5,edge(a,t),edge(b,t));
      }
    });
    for (const s of piers) {
      for (const e of sides) bar("#bbb8af",9.7,[s+e*4.8,m-9,3.3],[s+e*4.8,m+9,3.3]);
      // Upright square beams point along the map axes. Lay these
      // across the road so the broad faces of each wall follow the
      // actual bearing of the bridge. Two posts close the ends.
      for (const e of sides) {
        const x = s + e * 4.5;
        for (const i of range(9)) {
          const y = 10 + i * 4.25;
          bar(stone,4.25,[x,m-4.5,y],[x,m+4.5,y]);
        }
        for (const d of sides) bar(stone,3.9,[x,m+d*4.5,6],[x,m+d*4.5,h(s)-13]);
      }
    }
  }
  // The outboard cycleway follows its own lower abutment at Eagle Farm.
  pairs(sections,(a,b) => {
    bar("#9ba7a6",1.3,[a,-64,walk(a)-0.95],[b,-64,walk(b)-0.95]);
    bar(stone,0.85,[a,-62.25,east(a)+0.36],[b,-62.25,east(b)+0.36]);
  });
  drawn.add("Sir Leo Hielscher Bridges");
}

story();
kangaroo();
bonner();
goodwill();
kurilpa();
victoria();
williamJolly();
captainCook();
goBetween();
merivale();
albert();
eleanor();
breakfast();
taylor();
gateway();

// The strips may meet near a curved landing. Only keep one copy of a
// member if two bays share it, for instance at a central pier.
const unique = new Map(beams.map((b) => [b.join(), b]));
scene.beams = scene.beams.filter((b) => !unique.has(b.join()));
scene.beams.push(...unique.values());
const supported = new Set(["w502370129", "w507264554", "w483377636", "w956590153", "w1358506442", "w588831378"]);
if (scene.unhung) scene.unhung = scene.unhung.filter(([id]) => !supported.has(id));
if (!scene.unhung?.length) delete scene.unhung;
if (output) {
  mkdirSync(output, { recursive: true });
  writeFileSync(join(output, "strings.json"), JSON.stringify({ bulbs, washes }, null, 2) + "\n");
}
writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
console.log(drawn.size + " crossings, " + unique.size + " beams and " + bulbs.length + " rows of lights.");
