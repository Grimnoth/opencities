// Run after brisbane-southbank-wharves.mjs, from the repository root:
// node site/scripts/art/brisbane-wharves-grounds.mjs
// The rock face behind Howard Smith Wharves, the terraces and lawns in front of it, and the trees on the slope.
// The hills on the map smear the cliff over 30 meters, so the rock stands out to where the slope begins.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { onRoads, within } from "../../../packages/opencities/src/builder/standing.mjs";
import { OVAL, PALM, ROUND, SPREADING, USUAL, withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";
import { folder, put, rad, read, structure, track } from "./brisbane-southbank-kit.mjs";
import { along, rect, round } from "./tools.mjs";
const { sin, cos, min, max, floor, ceil, hypot, PI } = Math;
const noise = (a) => { const r = sin(a * 127.1 + 11.7) * 43758.5453; return r - floor(r); };

// Everything here is in meters east and north of the middle of the map.
const { center } = read("place"), EAST = 111320 * cos(center[0] * rad);
const spot = ([e, n]) => [center[0] + n / 111320, center[1] + e / EAST];
const height = groundFrom(read("scene").hills, true), ground = ([e, n]) => height([2 * e, 2 * n]);
// A model stands on the ground at its own spot, rounded as the builder does.
function stand(at) {
  const [lat, lon] = spot(at).map((v) => +v.toFixed(6)), e = (lon - center[1]) * EAST, n = (lat - center[0]) * 111320;
  const foot = Math.round(10 * groundFrom(read("scene").hills)([2 * e, 2 * n])) / 10;
  return { at: [lat, lon], point: ([x, y], z) => [x - e, z - foot, n - y] };
}

// ---- The rock ----

// The foot of the face, from the hotel to the last house below the cliff. It follows OpenStreetMap's cliff
// w52014618, moved towards the river where the riverwalk (w679146324) and the cottages leave room.
const foot = track([[700, 777], [711, 765], [721, 761], [727, 764.5], [735, 764.5], [741, 757], [756, 753.8], [779, 754.2], [796.5, 750], [814, 741], [834, 729.6], [851, 720.2], [867, 710.6], [879.5, 702], [889, 696], [896, 690.5], [904, 687.5], [912, 685.5], [921, 679], [930, 671.5], [937.5, 663.5], [944, 654], [951, 646.5], [963, 636], [974, 627], [984, 618.5], [994, 611.5], [996, 601], [986, 594], [980, 584], [982, 572], [991, 563], [1002, 553], [1004, 546], [996, 536.5], [985, 527]]);
// How far back the top meets the hill again. Bowen Terrace runs close behind the middle.
const back = [[0, 12], [30, 18], [150, 20], [205, 19], [235, 16], [265, 16], [300, 20], [335, 24], [352, 26], [385, 27], [402, 20], [425, 17], [445, 8]];
const taper = (u) => max(0, min(1, (u - 4) / 20, (foot.length - u) / 16));
/** Heights across the rock at one place: the foot, the edge, halfway back and where it meets the hill. */
function across(u) {
  const reach = along(back, u), up = (d) => ground(foot.at(u, d)), k = taper(u), rough = noise(floor(u / 9)) * 1.7 + sin(u / 17) * 0.8;
  const end = up(reach), low = min(up(0), up(-2)), edge = max(up(3.6) + 0.35, low + k * (end - 2.6 + rough - low));
  const half = max((edge + end) / 2 + 0.5, up((reach + 3.6) / 2) + 0.35);
  return { reach, low: low - 1.6, edge, half, end: end - 0.3 };
}
/** The height of the rock's top, where a tree needs to stand above the map's own ground. */
function cap(u, d) {
  const { reach, edge, half, end } = across(u);
  return d < 3 || d > reach ? -Infinity : along([[3, edge], [(reach + 3.6) / 2, half], [reach, end]], d);
}
// Nearly black streaks between warm brown stone, as in the photos. Green hangs over the edge, mostly in the west.
const stone = ["#2d2a29", "#3c3633", "#4c433d", "#5e5147", "#706051", "#836f5d", "#5b5551"];
const moss = ["#46542d", "#58683a", "#6b7c43"];
function rock(far) {
  const s = structure(), { at, point } = stand([870, 712]);
  const rows = far ? [0, 1] : [0, 0.13, 0.27, 0.4, 0.55, 0.7, 0.86, 1];
  // Upright joints split the face into columns. Each stands a little in front of or behind the next.
  const stations = [];
  for (let u = 0, k = 0; u < foot.length; k++) {
    const wide = far ? 7.4 : 2.1 + 3.8 * noise(k + 0.5), out = far ? 0 : 1.5 * noise(k + 70), next = min(foot.length, u + wide);
    if (far) stations.push([u, 0.7, k]); else stations.push([u + 0.12, out, k], [next - 0.12, out, k]);
    u = next;
  }
  stations.push([foot.length, 0, 999]);
  const line = ([u, out, k], i) => {
    const { reach, low, edge, half, end } = across(u), ragged = far ? 0 : (noise(k + 300) - 0.3) * 1.3 * taper(u);
    const face = rows.map((v, j) => {
      const inner = j && v < 1 ? 1 : 0, jut = far ? 0 : inner * (1.1 * noise(k * 13 + j) + 0.45 * noise(i * 7 + j * 3));
      return point(foot.at(u, 3.5 * v ** 0.8 - out * (1 - v * 0.5) - jut), low + (edge + ragged - low) * (v + (far ? 0 : inner * 0.05 * (noise(k * 5 + j * 11) - 0.5))));
    });
    return [...face, point(foot.at(u, (reach + 3.6) / 2), half), point(foot.at(u, reach), end)];
  };
  let a = line(stations[0], 0);
  for (let i = 1; i < stations.length; i++) {
    const [u, , k] = stations[i], b = line(stations[i], i), zone = 0.5 + 0.28 * sin(u / 19) + 0.2 * sin(u / 7.3), west = u < 205;
    for (let j = 0; j + 1 < a.length; j++) {
      const top = j >= rows.length - 1, shade = (n) => "stone " + stone[max(0, min(6, floor((noise(k * 3 + 0.2) * 0.6 + zone * 0.34 + noise(k * 17 + j + n) * 0.2 - (west ? 0.1 : 0)) * 7)))];
      const green = top || (!far && j === rows.length - 2 && noise(k * 3.1) < (west ? 0.75 : 0.3)), leaf = "planting " + moss[floor(noise(k * 7 + j) * 3)];
      s.tri(green ? leaf : shade(0), a[j], b[j], b[j + 1]);
      s.tri(green ? leaf : shade(0.3), a[j], b[j + 1], a[j + 1]);
      // Scrub holds on to the ledges and hangs over the edge.
      if (far || top || noise(i * 9 + j * 5) > (j === rows.length - 2 ? 0.4 : west ? 0.13 : 0.05)) continue;
      const size = 0.6 + 0.9 * noise(i * 3 + j), c = a[j + 1].map((v, n) => (v + b[j + 1][n]) / 2), dx = b[0][0] - a[0][0], dz = b[0][2] - a[0][2], l = hypot(dx, dz) || 1;
      const leafAt = (side, up, out, n) => [c[0] + (dx * side - dz * out) / l * size, c[1] + (up + 0.5 * (noise(i * 5 + j + n) - 0.5)) * size, c[2] + (dz * side + dx * out) / l * size];
      const ring = [leafAt(-1, 0, -0.1, 1), leafAt(-0.6, -0.9, 0.5, 2), leafAt(0.5, -1.1, 0.45, 3), leafAt(1.1, -0.1, -0.1, 4), leafAt(0.5, 0.8, 0.15, 5), leafAt(-0.5, 0.9, 0.1, 6)], nose = leafAt(0, 0, 0.9, 7), color = moss[floor(noise(i + j * 3) * 3)];
      ring.forEach((p, n) => s.tri("planting " + (n === 1 || n === 2 ? "#3c4828" : color), p, ring[(n + 1) % 6], nose));
    }
    a = b;
  }
  return s;
}

// ---- The terraces ----

const rust = "metal #7b4329", timber = "paint #9a7b5f", iron = "metal #33393c", rail = "metal #59605f", lamp = "lamp #ffd79a", linen = "#e9e3d3";
// The deck between the brewery shed and Barrel Hall rises a little to the east, like the two floors beside it.
const quay = [[757, 713.6], [788, 713.6], [789.5, 718], [786.5, 726.5], [757, 729]], floorAt = ([e]) => 7.5 + (e - 757) * 0.045;
/** Rows of umbrellas: start, end, how many, and two colors that take turns. */
const shades = [
  [[760.5, 716.5], [784, 716.5], 6, "#e8e4da", "#2c3f7c", floorAt], [[762, 721], [783.5, 721], 6, "#e8e4da", "#2c3f7c", floorAt], [[760.5, 725.5], [773, 725.3], 4, "#e8e4da", "#2c3f7c", floorAt],
  [[766, 732], [779, 738.5], 4, "#e8e4da", "#2c3f7c"],
  [[908.5, 653.8], [943.9, 606.6], 12, linen, linen], [[912.1, 654], [944.5, 610.8], 9, linen, "#b8483c"],
  [[647.5, 700.3], [681, 700.3], 8, "#ece7dc", "#c9463c", () => 7.65],
  [[688, 764.5], [705, 763.5], 5, linen, linen, () => 20.35], [[686, 769.5], [701, 768.5], 4, linen, linen, () => 20.35]
];
const tents = [[764.5, 741], [772, 742.8]];
const lifts = [
  // OpenStreetMap w679146322 and w654365727. The bridges lead to the top of the cliff.
  { at: [730.9, 761.4], to: [745.7, 783.7], deck: 33.3 },
  { at: [990.7, 604.5], to: [1001, 621], deck: 26.4 }
];
// Curved street lamps along the riverwalk and the lawn, and the rail at the water.
const lamps = [[759, 744.6], [781, 745.2], [848, 690], [861, 674.5], [871.5, 660], [886, 683.5], [903.5, 664], [926.5, 648], [938, 622.5], [955.5, 606], [960.5, 588], [962.5, 570]];
const rails = [[[843.5, 687.5], [853, 679.5], [862.5, 667], [866, 662.5]], [[875.5, 653], [884, 644]], [[949, 600], [953, 585], [955, 570], [952.5, 558]]];

function terraces(far) {
  const s = structure(), { at, point } = stand([815, 700]), flat = (ring, z) => ring.map((p) => point(p, typeof z === "function" ? z(p) : z));
  const bar = (m, a, za, b, zb, w, h) => s.bar(m, point(a, za), point(b, zb), w, h);
  const rise = (p) => ground(p);
  s.skin("paint #57493f", [flat(quay, 3.6), flat(quay, (p) => floorAt(p) - 0.3)], { cap: false });
  s.skin(timber, [flat(quay, (p) => floorAt(p) - 0.3), flat(quay, floorAt)]);
  // From far away only the big things count.
  if (!far) for (const [a, b, n, one, two, z = rise] of shades) for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0, loose = z === floorAt ? 0.5 : 0.9, p = [a[0] + (b[0] - a[0]) * t + (noise(i + a[0]) - 0.5) * loose, a[1] + (b[1] - a[1]) * t + (noise(i * 3 + a[1]) - 0.5) * loose];
    const y = z(p), r = 1.55 + 0.25 * noise(i * 5 + a[1]), sides = 8;
    const ring = Array.from({ length: sides }, (_, k) => [p[0] + r * cos((k + 0.5) * 2 * PI / sides), p[1] + r * sin((k + 0.5) * 2 * PI / sides)]), tip = point(p, y + 2.95);
    ring.forEach((q, k) => {
      const c = ring[(k + 1) % sides];
      s.tri("paint " + (k % 2 ? one : two), point(q, y + 2.35), point(c, y + 2.35), tip);
      s.tri("paint #b9b2a4", point(c, y + 2.35), point(q, y + 2.35), point(p, y + 2.6));
    });
    s.bar(iron, point(p, y - 0.1), point(p, y + 2.9), 0.07);
    const [x, , d] = point(p, 0), top = point(p, y + 0.74)[1];
    s.skin(timber, [round(0.62, top - 0.06, 6, x, d), round(0.62, top, 6, x, d)], { base: true });
    if (i % 2) s.bar(lamp, point(p, y + 2.28), point(p, y + 2.42), 0.17);
  }
  // White tents with one high point each.
  for (const p of tents) {
    const y = rise(p), [x, , z] = point(p, 0), up = point(p, y)[1], ring = (w, h) => rect(x, z, w, w, up + h);
    s.skin("paint #efece4", far ? [ring(6, 2.5), ring(0.3, 5.2)] : [ring(6, 2.3), ring(6, 2.6), ring(2.4, 3.6), ring(0.3, 5.2)]);
    if (!far) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.bar(iron, [x + i * 2.9, up - 0.2, z + j * 2.9], [x + i * 2.9, up + 2.4, z + j * 2.9], 0.1);
    if (!far) s.skin(lamp, [rect(x, z, 2.6, 0.16, up + 2.42), rect(x, z, 2.6, 0.16, up + 2.52)], { base: true });
  }
  // Rusty steel towers with a lift, each with a bridge to the street above.
  for (const { at: p, to, deck } of lifts) {
    const [x, , z] = point(p, 0), low = point(p, rise(p) - 2)[1], h = point(p, deck)[1], l = hypot(to[0] - p[0], to[1] - p[1]), way = [(to[0] - p[0]) / l, (to[1] - p[1]) / l];
    s.skin(rust, [rect(x, z, 3, 3.4, low), rect(x, z, 3, 3.4, h + 3.3)]);
    s.skin("metal #4d5557", [rect(x, z, 3.6, 4, h + 3.3), rect(x, z, 3.6, 4, h + 3.55)], { base: true });
    if (!far) s.skin("glass #38474d", [rect(x, z, 1.9, 3.5, low + 3), rect(x, z, 1.9, 3.5, h + 2.9)]);
    const q = (t, side) => [p[0] + way[0] * l * t - way[1] * side, p[1] + way[1] * l * t + way[0] * side], t0 = 1.6 / l;
    bar("metal #6d7576", q(t0, 0), deck - 0.15, q(1, 0), deck - 0.1, 1.9, 0.3);
    if (!far) for (const side of [-1, 1]) {
      bar(rail, q(t0, side), deck + 1.1, q(1, side), deck + 1.15, 0.08);
      for (let k = 0; k <= 10; k++) bar(rail, q(t0 + (1 - t0) * k / 10, side), deck, q(t0 + (1 - t0) * k / 10, side), deck + 1.1, 0.06);
    }
  }
  // Rusty beams over the riverwalk, at the end of the brewery shed.
  for (const e of [729, 742, 755]) for (const n of [744, 751.6]) bar(rust, [e, n], rise([e, n]) - 0.3, [e, n], 12.4, 0.26);
  for (const n of [744, 751.6]) bar(rust, [727, n], 12.3, [757, n], 12.3, 0.24, 0.34);
  if (far) s.quad(rust, ...[[727, 743.4], [757, 743.4], [757, 752.2], [727, 752.2]].map((p) => point(p, 12.55)));
  else for (let e = 727.2; e < 757; e += 0.85) bar(rust, [e, 743.2], 12.55, [e, 752.4], 12.55, 0.11, 0.2);
  if (far) return s;
  for (const e of [733, 739, 745, 751]) bar(lamp, [e, 747.3], 12.16, [e, 748.3], 12.16, 0.16);
  // Warm light under the awnings of the two white sheds and along the terrace of the low hotel wing.
  for (const [a, b, n, z] of [[[679, 715.6], [755.5, 716.6], 17, 10.56], [[613, 721.7], [646, 722.2], 8, 11.5], [[687, 757.8], [706, 757.4], 5, 20.6]]) for (let i = 0; i < n; i++) {
    const on = (v) => [a[0] + (b[0] - a[0]) * v / n, a[1] + (b[1] - a[1]) * v / n];
    bar(lamp, on(i + 0.25), z, on(i + 0.75), z, 0.13);
  }
  // The rail at the water and around the deck, with a small warm light on every other post.
  for (const line of [...rails.map((l) => [l, rise]), [[[757.4, 714], [787.6, 714]], floorAt]]) {
    const [points, z] = line, path = track(points), n = ceil(path.length / 2.2);
    for (let i = 0; i <= n; i++) {
      const p = path.at(path.length * i / n), q = path.at(path.length * (i + 1) / n), y = z(p);
      bar(rail, p, y - 0.1, p, y + 1.1, 0.07);
      if (i < n) for (const h of [1.1, 0.62]) bar(rail, p, y + h, q, z(q) + h, 0.055);
      if (i % 3 === 1) bar(lamp, p, y + 1.12, p, y + 1.3, 0.16);
    }
  }
  for (const p of lamps) {
    const y = rise(p), to = (d, h) => point([p[0] + d, p[1]], y + h), arc = [[0, 4.3], [0.2, 4.95], [0.65, 5.15], [1.05, 4.85]];
    s.bar(iron, to(0, -0.2), to(0, 4.3), 0.13);
    arc.slice(1).forEach(([d, h], i) => s.bar(iron, to(...arc[i]), to(d, h), 0.08));
    const [x, , z] = to(1.05, 0), h = to(0, 4.6)[1];
    s.skin(iron, [round(0.4, h, 6, x, z), round(0.08, h + 0.3, 6, x, z)]);
    s.skin(lamp, [round(0.12, h - 0.16, 5, x, z), round(0.2, h - 0.01, 5, x, z)], { base: true });
  }
  return s;
}

const commons = "Wikimedia Commons by Kgbo and John Robert McPherson (CC BY-SA 4.0)";
const add = (draw, at, data) => put("brisbane-wharves-grounds", draw, { land: true, hollow: true, open: true, terrainFit: true, at: stand(at).at, ...data });
await add(rock, [870, 712], { id: "howard-smith-wharves-cliff", building: "w52014618", name: "Cliffs at Howard Smith Wharves", notes: `The line of the cliff follows OpenStreetMap and the height follows the hills on the map. The steepness of the rock, its joints, ledges and colors are estimated from photos on ${commons}.` });
await add(terraces, [815, 700], { id: "howard-smith-wharves-terraces", building: "w679146324", name: "Terraces at Howard Smith Wharves", notes: `The lifts follow OpenStreetMap. The deck, umbrellas, tents, beams, rail and lamps show what stands there, but their number, places, sizes and colors are estimated from photos on ${commons} and by jernejk.` });

// ---- Green ground and trees ----

// Plants cover these slopes in Sentinel-2 images (contains modified Copernicus Sentinel data 2026), but the map has no park there.
const greens = [
  // The slope between the riverwalk and Bowen Terrace, and the lawns on both sides of it.
  [[706, 768], [712, 758], [735, 752.5], [757, 751.5], [780, 752.5], [796, 748.5], [830, 729], [866, 709.5], [880, 699], [895, 689], [905, 700], [893, 723], [860.5, 752], [838, 765], [829, 770], [797, 782], [765, 786], [742, 783], [716, 781], [700, 776]],
  [[757.5, 745], [757.5, 729], [787, 727], [792, 739], [778, 745.5]],
  [[850, 689], [857.5, 685], [866, 672], [876, 659], [888, 661], [900, 667], [886, 685], [872, 698], [861, 700]],
  [[895, 689.5], [911, 685], [920, 678], [929, 670], [943, 652.5], [950, 645], [962, 634.5], [973, 625.5], [984, 617], [976, 621], [972, 626], [953.5, 643], [948, 643], [937, 655], [929, 667], [915, 677], [905, 681]],
  // By the river west of the restaurant, and the bank behind the hotel.
  [[556, 738], [557, 722], [594, 722], [594.5, 739], [584, 742]],
  [[590, 809], [596, 787], [640, 786.5], [676, 787], [672, 798], [655, 806], [632, 811], [612, 812]],
  // Two groves north of the bridge.
  [[832, 840], [846, 843], [872, 838], [886, 822], [872, 806], [857, 783], [846, 787], [846, 806], [836, 818]],
  [[554, 897], [571, 892], [580, 924], [563, 929]],
  [[956, 617], [961, 592], [963, 568], [961, 548], [972, 538], [978, 548], [989, 562], [982, 572], [980, 586], [990, 597], [992, 610], [978, 621], [966, 622]]
];
const scene = read("scene"), rows = greens.map((ring) => ring.flat().map((v) => Math.round(v * 4) / 2));
for (const row of rows) if (!scene.green.some((g) => g.join() === row.join())) scene.green.push(row);
// The map had no height for the apartments above the rock (Petrie Point), so they stood two floors high. Photos from the river show five to seven.
// Only the height changes here: sections for a building with a relation's id would stop its whole square from packing.
const flats = scene.buildings.find(([id]) => id === "r9889759");
if (flats?.[1] === 12) flats[1] = 30;
writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));

const ringOf = (row, n) => Array.from({ length: (row.length - n) / 2 }, (_, i) => row.slice(n + 2 * i, n + 2 * i + 2));
const house = within([...scene.buildings.map((row) => ringOf(row, 2)), ...scene.parts.map((row) => ringOf(row, 10))]), street = onRoads(scene.roads.map((row) => [row[0], ringOf(row, 1)]));
const file = join(folder, "trees.bin"), data = readFileSync(file), old = new Int16Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.length)), trees = [];
// The typical trees on the slope and in front of it make room. Some stand inside the new rock.
const felled = [[700, 776], [712, 757], [757, 751], [757, 712], [789, 712], [795, 741], [864, 703], [884, 686], [906, 663], [931, 650], [934, 636], [948, 612], [957, 560], [962, 536], [985, 524], [1006, 545], [1016, 560], [1012, 606], [962, 664], [893, 724], [861, 753], [829, 771], [797, 783], [742, 784]].map((p) => p.map((v) => v * 2));
for (let i = 0; i < old.length; i += 3) if (!inside([old[i], old[i + 1]], felled)) trees.push([old[i], old[i + 1], old[i + 2]]);
const planted = [], lone = ([e, n], r) => planted.every(([x, y]) => hypot(x / 2 - e, y / 2 - n) > r), underBridge = ([e, n]) => n > 690 && e > 645 && e < 681 - (n - 740) * 0.03, clear = (p, r) => !underBridge(p) && lone(p, r) && !house(p.map((v) => v * 2)) && !street(p.map((v) => v * 2));
const plant = (p, high, shape) => planted.push([Math.round(p[0] * 2), Math.round(p[1] * 2), withShape(Math.round(high * 10), shape)]);
const atLift = (p, r) => lifts.some(({ at, to }) => hypot(p[0] - at[0], p[1] - at[1]) < r || hypot(p[0] - to[0], p[1] - to[1]) < r - 2);
const kind = (v) => [USUAL, OVAL, ROUND, SPREADING][floor(noise(v) * 4)];
// In front of the rock, mostly in the west, where trees hide half of it. Some grow out of the face.
for (let u = 20, i = 0; u < foot.length - 12; u += u < 205 ? 3.7 : 6.6, i++) {
  const west = u < 205, d = (west ? 4.4 : 1.6) * noise(u * 1.9) - 2.4, p = foot.at(u, d);
  if (noise(u * 3) < (west ? 0.9 : 0.62) && !atLift(p, 5) && clear(p, 2.6)) plant(p, west ? 5 + 7.5 * noise(u * 7) : 2.8 + 4 * noise(u * 7), kind(u));
}
const front = planted.length;
// On top. A tree on the rock needs a longer trunk, because the viewer plants it on the map's own ground below.
for (let i = 0; i < 2200 && planted.length < front + 165; i++) {
  const u = 6 + noise(i * 1.3) * (foot.length - 14), west = u < 205, d = 4.2 + 31 * noise(i * 2.7 + 5), p = foot.at(u, d);
  if (atLift(p, 7) || (!inside(p, greens[0]) && d > along(back, u) + 11) || !clear(p, west ? 4.6 : 5.4)) continue;
  const lift = max(0, cap(u, d) - ground(p)), own = west ? 6.5 + 6 * noise(i + 0.4) : 4.5 + 5 * noise(i + 0.4);
  plant(p, own + lift, kind(i * 5));
}
const cliff = planted.length;
// Date palms by the riverwalk and the cottages, and a few trees on the lawns.
for (const [i, p] of [[909, 668], [906.5, 673], [902.5, 677.5], [936, 641], [938.5, 645.5], [955, 612], [957.5, 606], [791, 741.5], [860, 690], [953, 624]].entries()) if (clear(p, 2)) plant(p, 6.4 + 2 * noise(i), PALM);
for (const [e, n, h] of [[761, 737, 5.5], [781.5, 742, 6], [871, 681, 5], [966, 574, 6], [972, 560, 8], [968, 549, 9], [975, 590, 5.5], [972, 606, 5], [966, 540, 8]]) if (clear([e, n], 2.5)) plant([e, n], h, ROUND);
// Around the northern end of the bridge, where the images show dense green but the map had no trees.
for (const [ring, n, low, high] of [
  [[[557, 739], [557, 723], [593, 723], [593, 739]], 11, 8, 12.5], [[[596, 809], [600, 788], [643, 788], [643, 805]], 12, 6, 10], [[[500, 773], [512, 767], [537, 799], [594, 861], [589, 866], [530, 806]], 22, 7, 12],
  [[[556, 895], [572, 893], [577, 924], [562, 927]], 7, 9, 14], [[[476, 880], [492, 843], [506, 856], [503, 872], [487, 889]], 6, 8, 13], [[[545, 960], [590, 917], [612, 888], [620, 884], [618, 891], [560, 950]], 9, 6, 10], [[[742, 842], [774, 841], [774, 859], [761, 862]], 5, 5, 8], [[[682, 789], [701, 774], [737, 780], [701, 801]], 8, 7, 11]
]) for (let i = 0, k = 0; i < 400 && k < n; i++) {
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), at = (list, v) => min(...list) + (max(...list) - min(...list)) * noise(v + list[0]), p = [at(xs, i * 1.7), at(ys, i * 2.3)];
  if (inside(p, ring) && clear(p, 4.2)) { plant(p, low + (high - low) * noise(i * 3.3), kind(i)); k++; }
}
// Palms in front of the apartments above the lift.
for (const [i, p] of [[729, 826], [736, 823], [752, 829], [771, 826], [789, 820], [797, 814]].entries()) if (clear(p, 3)) plant(p, 9 + 3 * noise(i), PALM);
// A typical tree right beside a new one goes, so a second run finds only its own trees there.
const kept = trees.filter(([x, y]) => planted.every(([a, b]) => hypot(a - x, b - y) > 5));
const all = [...kept, ...planted].sort(([x, y, t], [a, b, v]) => x - a || y - b || t - v);
writeFileSync(file, Buffer.from(Int16Array.from(all.flat()).buffer));
const about = join(folder, "place.json");
writeFileSync(about, readFileSync(about, "utf8").replace(/("trees": ?)\d+/, `$1${all.length}`));
console.log(`Howard Smith Wharves: ${old.length / 3 - kept.length} trees gone, ${cliff} at the cliff and ${planted.length - cliff} around it, ${all.length} in all.`);
