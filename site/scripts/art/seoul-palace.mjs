// node --experimental-strip-types site/scripts/art/seoul-palace.mjs after building Seoul. Sources checked 2026-12-27.
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { area, inside, insideOf, middle, project, tidy } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { grounds } from "./seoul-grounds.mjs";
import { roof } from "./seoul.mjs";
import { glb, plus, round, shape, sub } from "./tools.mjs";

const folder = process.argv[2] ?? "places/kr/seoul";
const stone = "stone #d3cbbd", red = "paint #944337", jade = "paint #356458", brown = "paint #704934";
const both = [-1, 1];

// These estimates in meters replace the city-wide guess, never a mapped height.
// https://royal.khs.go.kr/ROYAL/contents/R701000000.do?schGroupCode=gbg&schGroupCodeNm=%EA%B2%BD%EB%B3%B5%EA%B6%81
const tiers = { w380863259: 21.5, w170199455: 16.5, w380863258: 13.5, r10647050: 18 }; // The last is Sungnyemun, with its stone base.
const heights = {
  ...tiers, w170403802: 10.5, w170403828: 9.5, w380863260: 11, w181574577: 13,
  w415700718: 11, w279963624: 12, r18542359: 12, w377289797: 9, w170403801: 10,
  w181574567: 10,
  // Old buildings outside the grounds: Gyeonghuigung, Jogyesa's main hall, a pavilion, the
  // Blue House's guest house, and wooden houses, Go Hui-dong's first.
  w196071778: 9, w196072052: 11, w196072055: 8, w432721256: 12, w369965884: 7, w588133087: 6,
  w772867875: 5, w305726105: 5, w555212442: 5, r5497987: 5, w369965861: 5,
};
// Later buildings: height, roof, windows, wall and roof colors.
const later = {
  w170403825: [10.5, 1, 1, "#e2e4dc", "#c7cfd0"], // Greenhouse
  r10718798: [14, 0, 3, "#d3cbbd", "#bab7ae"], // Stone museum
  w517072312: [14, 0, 3, "#9f5544", "#434448"], // Dondeokjeon
  w381755268: [8, 1, 3, "#c4ae8f", "#617874"], // Jeonggwanheon
  w646147127: [10, 1, 3, "#9f5544", "#434448"], // Jungmyeongjeon
  w611143901: [8, 1, 3, "#bdb6a8", "#7d5a48"], // Yi Jungu's house
  w633165623: [8, 0, 0, "", ""],
};
// The map marks all of Unhyeongung's grounds as one building, over the eight
// real buildings inside. Leave that outline out, so the yards stay open.
const wholeGrounds = "w184444070";
const warehousesAndShop = ["w446778285", "w1279065116", "w1279065117", "w1279065118", "w301276771"];

const cross = ([x, y], [a, b]) => x * b - y * a;
const dot = ([x, y], [a, b]) => x * a + y * b;
const length = ([x, y]) => Math.hypot(x, y);
function turn(p, i, ring) {
  const a = sub(p, ring.at(i - 1)), b = sub(ring[(i + 1) % ring.length], p);
  return Math.atan2(cross(a, b), dot(a, b));
}
const inner = (p, i, ring) => turn(p, i, ring) < -Math.PI / 12;

function footprint(rings) {
  const points = rings.flat();
  const span = (axis) => {
    const at = points.map((q) => dot(q, axis));
    return (Math.max(...at) - Math.min(...at)) / length(axis) / 2;
  };
  let box = Infinity, ratio;
  for (const ring of rings) for (const [i, p] of ring.entries()) {
    const [x, y] = sub(p, ring.at(i - 1));
    const w = span([x, y]), d = span([-y, x]);
    if (w * d < box) [box, ratio] = [w * d, Math.max(w, d) / Math.min(w, d)];
  }
  const size = rings.reduce((sum, ring) => sum + area(ring), 0);
  return { size, fill: size / box, ratio };
}

// Measure the whole building before cutting it up. A gallery can wrap around
// three sides of a yard, or be just one long, narrow rectangle.
function estimate(rings) {
  const { size, fill, ratio } = footprint(rings);
  if (size < 100 || ratio > 5 || (fill < 0.7 && (rings.length > 1 || rings[0].some(inner)))) return 6;
  return size < 250 ? 7 : 9;
}

// The map joins courtyards by doubled edges, sometimes diagonally through
// several wings. Open the loops and rejoin each by the shortest way out.
function openYards(ring) {
  if (new Set(ring.map(String)).size === ring.length) return ring;
  const path = [], loops = [];
  for (const p of [...ring, ring[0]]) {
    const i = path.findIndex((q) => q[0] === p[0] && q[1] === p[1]);
    if (i >= 0) {
      const loop = path.splice(i);
      if (loop.length > 2) loops.push(loop);
    }
    path.push(p);
  }
  let outer = loops.find((r) => area(r) > 0);
  const holes = loops.filter((r) => area(r) < 0);
  if (!outer || holes.length + 1 !== loops.length) return;
  while (holes.length) {
    let best;
    for (const hole of holes) for (const [j, p] of hole.entries()) for (const [i, a] of outer.entries()) {
      const side = sub(outer.at(i - 1), a);
      const q = plus(a, side, Math.max(0, Math.min(1, dot(sub(p, a), side) / dot(side, side))));
      const d = length(sub(p, q));
      if (!best || d < best.d) best = { hole, i, j, q, d };
    }
    const { hole, i, j, q } = best;
    if (!inside(middle([hole[j], q]), ring)) return;
    holes.splice(holes.indexOf(hole), 1);
    outer = tidy([...outer.slice(0, i), q, ...hole.slice(j), ...hole.slice(0, j + 1), q, ...outer.slice(i)]);
  }
  return outer;
}

// Extend either wall at an inside corner to the first wall it meets. The two
// sides of a slit to a courtyard run opposite ways; hit only the one facing us.
function cut(ring, direction) {
  const p = ring[0];
  let distance = Infinity, end, edge;
  for (let i = 1; i < ring.length - 1; i++) {
    const a = ring[i], side = sub(ring[i + 1], a), across = cross(direction, side);
    if (across <= 0) continue;
    const offset = sub(a, p), t = cross(offset, side) / across, u = cross(offset, direction) / across;
    if (t <= 1e-8 || t >= distance || u < -1e-8 || u > 1 + 1e-8) continue;
    distance = t;
    edge = i;
    end = u < 1e-8 ? a : u > 1 - 1e-8 ? ring[i + 1] : plus(a, side, u);
  }
  if (!end || !inside(middle([p, end]), ring)) return;
  const halves = [[...ring.slice(0, edge + 1), end], [p, end, ...ring.slice(edge + 1)]];
  if (halves.every((r) => area(r) >= 4)) return { length: length(sub(end, p)), halves: halves.map(tidy) };
}

function wings(ring, budget = { left: 20 * ring.length }) {
  if (!ring.some(inner)) return [ring];
  // Trying the next shortest cut can save a skewed wing, but don't search
  // every possible partition of a large, irregular outline.
  if (--budget.left < 0) return;
  const cuts = [];
  for (const [i, p] of ring.entries()) {
    if (!inner(p, i, ring)) continue;
    const from = [...ring.slice(i), ...ring.slice(0, i)];
    for (const neighbor of [from.at(-1), from[1]]) {
      const option = cut(from, sub(p, neighbor));
      if (option) cuts.push(option);
    }
  }
  // Don't cut a triangular chip off a nearly straight wall. Small offsets
  // that would leave less than four square meters can stay on the wing.
  for (const { halves } of cuts.sort((a, b) => a.length - b.length)) {
    if (halves.some((r) => !r.some(inner) && footprint([r]).fill < 0.6)) continue;
    const a = wings(halves[0], budget);
    const b = a && wings(halves[1], budget);
    if (b) return [...a, ...b];
  }
  // A pair of deep corners can hide a narrow yard even in an almost full box.
  const deep = ring.map(turn).filter((angle) => angle < -Math.PI / 3);
  if (budget.left >= 0 && deep.length < 2 && footprint([ring]).fill > 0.8 && new Set(ring.map(String)).size === ring.length) return [ring];
}

function sections(row, ring, group, height) {
  const id = row[9];
  const [, kind, look, wall, tile] = later[id] ?? [height, row[2] === 1 ? 1 : 3, 3, row[6] || "#aa6250", row[7] || "#545454"];
  const top = height * 2;
  const part = (outline, roof, high = top, base = 0) =>
    [high, base, roof, roof ? Math.round((high - base) / 3) : 0, 0, look, wall, tile, group, id, ...outline.flat()];
  if (tiers[id]) {
    const low = Math.round(top * 0.55), center = middle(ring);
    const upper = ring.map((p) => plus(center, sub(p, center), 0.8).map(Math.round));
    return [part(ring, 1, low), part(upper, 1, top, low - Math.round(low / 3) + 1)];
  }
  const opened = openYards(ring), pieces = opened && wings(opened);
  const total = pieces?.reduce((sum, r) => sum + area(r), 0);
  if (!pieces || Math.abs(total - area(ring)) > area(ring) * 0.01) return [part(ring, 0)];
  return pieces.map((r) => part(r, kind));
}

export function courts(scene, facts, center) {
  const projection = project(center);
  const yards = Object.values(grounds).map((r) => insideOf(r.map(([lat, lon]) => projection.to({ lat, lon }))));
  const buildings = scene.buildings ?? [], parts = scene.parts ?? [], groups = new Set(parts.map((p) => p[8]));
  const keep = new Set([...warehousesAndShop, ...(scene.models ?? []).map((m) => m.id)]);
  for (const p of parts) if (p[1] > 0) keep.add(p[9]);
  const byId = Map.groupBy(parts, (p) => p[9]);
  for (const [id, top, ...flat] of buildings) {
    if (!byId.has(id)) byId.set(id, []);
    byId.get(id).push([top, 0, 0, 0, 0, 0, "", "", null, id, ...flat]);
  }
  const changes = [], added = [];
  let next = 1;
  for (const [id, rows] of byId) {
    if (!id || keep.has(id) || facts[id]?.height != null) continue;
    const rings = rows.map((p) => tidy(Array.from({ length: (p.length - 10) / 2 }, (_, i) => p.slice(10 + 2 * i, 12 + 2 * i))));
    const at = middle(rings.flat()), fixed = heights[id] ?? later[id]?.[0];
    if (!fixed && !yards.some((contains) => contains(at))) continue;
    const before = Math.max(...rows.map((p) => p[0])) / 2;
    if (id === wholeGrounds) {
      changes.push({ id, before, after: 0 });
      continue;
    }
    // Keep existing runs of pitched roofs. A single low roof can still span a yard.
    const pitched = before <= 11 && rows.every((p) => p[2]);
    if (!fixed && pitched && (rows.length > 1 || !rings[0].some(inner))) continue;
    const tiled = before <= 11 && rows.every((p) => p[5] === 3 && p[6] && p[7]);
    const after = fixed ?? (pitched || tiled || [6, 8, 10].includes(before) ? before : estimate(rings));
    let group = rows[0][8];
    if (group == null) {
      while (groups.has(next)) next++;
      if (next >= 100000) throw new Error(`No free building group for ${id}`);
      group = next++;
    }
    const made = rows.flatMap((row, i) => sections(row, rings[i], group, after));
    if (JSON.stringify(made) === JSON.stringify(rows)) continue;
    changes.push({ id, before, after });
    added.push(...made);
  }
  if (!changes.length) return changes;
  const changed = new Set(changes.map(({ id }) => id));
  scene.parts = [...parts.filter((p) => !changed.has(p[9])), ...added];
  // As in addToScene, appearances are seeded by the original block numbers.
  const gone = [...(scene.gone ?? [])], old = new Set(gone);
  let at = -1;
  scene.buildings = buildings.filter(([id]) => {
    do at++; while (old.has(at));
    if (!changed.has(id)) return true;
    gone.push(at);
    return false;
  });
  if (gone.length) scene.gone = gone.sort((a, b) => a - b);
  return changes;
}

// The mapped galleries beside Heungnyemun, as red walls on a stone base, and roofs without a
// recorded color. On the old grounds none of them is a painted roof like those in the city around.
export function tile(scene, center) {
  const projection = project(center);
  const yards = Object.values(grounds).map((r) => insideOf(r.map(([lat, lon]) => projection.to({ lat, lon }))));
  let changed = 0;
  scene.parts = scene.parts.flatMap((p) => {
    if (p[7]) return [p];
    const ring = tidy(Array.from({ length: (p.length - 10) / 2 }, (_, i) => p.slice(10 + 2 * i, 12 + 2 * i)));
    if (!yards.some((contains) => contains(middle(ring)))) return [p];
    changed++;
    const gallery = p[1] && !p[2] && p[6] === "#c68080" && wings(ring);
    if (gallery) return gallery.map((r) => [p[0], p[1], 3, Math.round((p[0] - p[1]) / 3), 0, ...p.slice(5, 7), "#545454", ...p.slice(8, 10), ...r.flat()]);
    return [[...p.slice(0, 7), p[2] ? "#545454" : "#bab7ae", ...p.slice(8)]];
  });
  return changed;
}

function pavilion() {
  const s = shape(), w = 34.4, d = 28.5;
  s.box(stone, 0, 0, w + 2, d + 2, -2, 0.45);
  // Twenty-four square outer supports, twenty-four round ones inside.
  for (let i = 0; i <= 7; i++) for (let j = 0; j <= 5; j++) {
    const x = w * (i / 7 - 0.5), z = d * (j / 5 - 0.5);
    if (!i || i === 7 || !j || j === 5) s.box(stone, x, z, 0.95, 0.95, 0.45, 5.2);
    else s.skin(stone, [0.45, 5.2].map((y) => round(0.49, y, 12, x, z)));
    s.skin(red, [5.6, 11.55].map((y) => round(0.32, y, 12, x, z)));
    s.box(jade, x, z, 1.3, 1.3, 10.7, 11.6);
  }
  for (let i = 0; i < 3; i++) s.box(brown, 0, 0, w + 1.4 - i * w * 2 / 7, d + 1.4 - i * d * 2 / 5, 5.2 + i * 0.22, 5.85 + i * 0.22);
  for (const side of both) for (const front of [true, false]) {
    const length = (front ? w : d) + 1.2, edge = side * ((front ? d : w) / 2 + 0.6);
    const at = (x, y) => front ? [x, y, edge] : [edge, y, x];
    for (const y of [6.1, 6.85, 10.7, 11.3]) s.bar(y < 7 ? brown : jade, at(-length / 2, y), at(length / 2, y), y < 7 ? 0.16 : 0.5);
    const count = front ? 56 : 40;
    for (let i = 0; i < count; i++) {
      const x = length * (i / count - 0.5);
      s.bar(red, at(x, 5.85), at(x, 6.85), i % 4 ? 0.09 : 0.2);
    }
  }
  s.box(jade, 0, 0, w + 2.5, d + 2.5, 11.5, 12);
  roof(s, 41, 35, 12, 21);
  return s.turn(-1.96);
}

function innerGate(at, turn, w, d) {
  const s = shape(), a = turn * Math.PI / 180;
  const bay = (w - 5) / 3, depth = d - 5;
  for (let i = 0; i <= 3; i++) {
    const x = (i - 1.5) * bay;
    for (const z of [0, depth / 2, -depth / 2]) {
      s.skin(stone, [-1, 0.55].map((y) => round(0.54, y, 12, x, z)));
      s.skin(red, [0.55, 6.5].map((y) => round(0.36, y, 12, x, z)));
    }
    for (const side of both) s.box(red, x * 0.91, side * (depth / 2 - 0.7), 0.52, 0.52, 7.8, 11.3);
  }
  for (const side of both) {
    for (let i = -6; i <= 6; i++) {
      const x = i * bay / 4;
      s.box(jade, x, side * depth / 2, 0.63, 2.3, 5.2, 6.55);
      s.box(red, x, side * depth / 2, 0.35, 2.65, 5.7, 6.05);
      s.box(jade, x * 0.91, side * (depth / 2 - 0.7), 0.55, 2.1, 10.35, 11.5);
    }
    s.box(red, side * bay * 1.5, 0, 0.3, depth, -1, 6);
  }
  s.box(jade, 0, 0, w - 3, d - 3, 5.9, 6.7);
  roof(s, w, d, 6.7, 9);
  s.box("paint #48372f", 0, 0, bay * 2.73, depth - 1.4, 7.25, 11.45);
  s.box("paint #272322", 0, depth / 2 - 0.39, 3.6, 0.16, 9.1, 10.4);
  roof(s, w - 1.4, d - 1.4, 11.5, 14.5);
  const gates = [-bay, 0, bay].map((x) => ({
    width: bay - 1.25, height: 4.5,
    ends: both.map((side) => {
      const z = side * (d / 2 + 1);
      return [at[0] + (x * Math.sin(a) - z * Math.cos(a)) / 111320, at[1] + (x * Math.cos(a) + z * Math.sin(a)) / 88230];
    }),
  }));
  return { drawing: s.turn(turn), at, gates };
}

async function install(building, name, { drawing, at, gates }, notes) {
  const file = `.cache/${building}.glb`;
  writeFileSync(file, glb(drawing), { flag: "wx" });
  try {
    await addLandmark(folder, file, {
      building, name, at, gates, by: "andyszy", credit: "OpenStreetMap contributors",
      source: `https://www.openstreetmap.org/way/${building.slice(1)}`, license: "ODbL-1.0",
      notes: `Original geometry in site/scripts/art/seoul-palace.mjs. Roof curves, details and colors estimated. ${notes}`,
    }, console.log);
  } finally {
    unlinkSync(file);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = join(folder, "scene.json"), place = JSON.parse(readFileSync(join(folder, "place.json")));
  if (place.id !== "kr/seoul") throw new Error("Expected Seoul");
  const scene = JSON.parse(readFileSync(file)), facts = JSON.parse(readFileSync(join(folder, "facts.json")));
  const changes = courts(scene, facts, place.center);
  console.log(`${changes.length} buildings changed (meters).`);
  if (changes.length) console.log("id\tbefore\tafter\n" + changes.map(({ id, before, after }) => `${id}\t${before}\t${after}`).join("\n"));
  console.log(`${tile(scene, place.center)} roofs on the old grounds got a color.`);
  const changed = new Set(changes.map(({ id }) => id));
  const flat = scene.parts.filter((p) => !p[2] && later[p[9]]?.[1] !== 0 && changed.has(p[9]));
  if (flat.length) console.warn("Kept flat tiled roofs on:", flat.map((p) => p[9]).join(", "));
  writeFileSync(file, JSON.stringify(scene));

  await install("w170199469", "Gyeonghoeru Pavilion", { drawing: pavilion(), at: [37.579750, 126.975967] },
    "Seven by five bays, square and round stone pillars and three floor levels: https://www.heritage.go.kr/DATA1/heritage/hub_img/html/cul_1111102240000.html. The mapped two levels yield a low automatic estimate; approximate dimensions from https://pynce43.tistory.com/566775.");
  await install("w279958876", "Geunjeongmun Gate", innerGate([37.577728, 126.976946], -2.86, 20.85, 12.85),
    "Three by two bays and double roof: https://encykorea.aks.ac.kr/Article/E0002441. Height estimated from the matching Heungnyemun Gate.");
  await install("w1583598361", "Heungnyemun Gate", innerGate([37.576953, 126.976904], -2.32, 21.7, 14.2),
    "Mapped 15 m roof. Three by two bays matching Geunjeongmun: https://dh.aks.ac.kr/sillokwiki/index.php/흥례문(興禮門).");
}
