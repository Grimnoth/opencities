// The lights of Brisbane after dark: lights.json in places/au/brisbane.
//   node site/scripts/art/brisbane-lights.mjs places/au/brisbane [FOLDER]
// FOLDER holds strings.json from brisbane-bridges.mjs. Without it, keep the river lights as they are.
// Run it again after the buildings with sections change, because a lit floor follows the wall it is on.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";

const [folder = "places/au/brisbane", made] = process.argv.slice(2), read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8"));
const scene = read("scene.json"), { exact, from } = project(read("place.json").center), up = groundOf(scene.hills), old = existsSync(join(folder, "lights.json")) ? read("lights.json") : {};
const n = (v, k) => Math.round(v * k) / k, meters = ([lat, lon]) => exact({ lat, lon }).map((v) => v / 2), spot = ([x, y]) => { const { lat, lon } = from([x * 2, y * 2]); return [n(lat, 1e7), n(lon, 1e7)]; };
const ground = ([x, y]) => up(x, -y);

// ---- Floors where the lights are still on ----

// Recessed corners matter here. A line between the outer corners alone would
// cross nearly nine metres of open air in front of Fortitude Valley station.
const area = (ring) => ring.reduce((sum, [x, y], i) => {
  const [u, v] = ring[(i + 1) % ring.length];
  return sum + x * v - y * u;
}, 0);
const around = (id, high) => {
  const own = join(folder, "buildings", `${id}.json`);
  const sections = existsSync(own) ? JSON.parse(readFileSync(own, "utf8")).sections ?? [] : [];
  if (sections.length) {
    // Follow the main wall, ignoring fins and posts. Like parts.ts, take the
    // floor height from all the sections on the ground, even for a setback.
    const floors = sections.filter((s) => (s.base ?? 0) <= high && s.top > high).map((s) => s.outline.map(meters));
    const ring = floors.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0];
    if (!ring) throw new Error(`${id} has no floor at ${high} m`);
    const base = sections.filter((s) => !s.base).flatMap((s) => s.outline.map(meters));
    return { ring, base: base.length ? base : sections[0].outline.map(meters) };
  }
  const plain = scene.buildings.find((b) => b[0] === id);
  if (!plain || high >= plain[1] / 2) throw new Error(`${id} has no floor at ${high} m`);
  const ring = Array.from({ length: (plain.length - 2) / 2 }, (_, i) => [plain[i * 2 + 2] / 2, plain[i * 2 + 3] / 2]);
  return { ring, base: ring };
};
/** One thin line of light along a floor, just outside the glass. */
const floor = (id, high, color, { step = 0.9, size = 0.72, walls } = {}) => {
  const { ring, base } = around(id, high), foot = base.reduce((sum, p) => sum + ground(p), 0) / base.length;
  if (area(ring) < 0) ring.reverse();
  const normals = ring.map(([x, y], i) => {
    const [u, v] = ring[(i + 1) % ring.length], d = Math.hypot(u - x, v - y);
    return [(v - y) / d, (x - u) / d];
  });
  // Meet the offsets of both adjacent walls, with a limit for acute corners.
  const out = ring.map(([x, y], i) => {
    const [a, b] = normals.at(i - 1), [u, v] = normals[i];
    const d = 0.52 / Math.max(0.65, 1 + a * u + b * v);
    return [x + (a + u) * d, y + (b + v) * d];
  });
  const at = (p) => [...spot(p), n(foot + high - ground(p), 10)];
  if (!walls) return [{ line: [...out, out[0]].map(at), step, size, colors: [color] }];
  // Or along some walls only, by their number in the outline.
  return walls.map((i) => ({ line: [out[i], out[(i + 1) % out.length]].map(at), step, size, colors: [color] }));
};
const floors = [
  ...floor("w219610204", 7.34, "#ff7a6b", { step: 0.6, size: 0.55 }),
  ...floor("w71185202", 17.4, "#5fb4f2"),
  ...floor("w24317212", 112, "#ff9d57"),
  ...floor("w24317212", 101.9, "#b583f5"),
  // Warm lamps by a doorway.
  { line: [[-27.4705619,153.0238936,1.84],[-27.4705535,153.0239045,1.84]], step: 0.32, size: 0.65, colors: ["#ffb55c"] },
  ...floor("w153545827", 112.6, "#8cc4ee", { size: 0.5 }),
  ...floor("w144179730", 88.5, "#b08af0"),
  ...floor("w1228878278", 4.4, "#6fded6", { step: 0.6, size: 0.82, walls: [0, 6, 7] }),
];

// ---- Fish Lane ----

/** The lane from Merivale Street past Hope Street and under the railway to Grey Street, from OpenStreetMap's ways 922464076, 39085648 and 23632342. */
const LANE = [[-27.4746526, 153.0162281], [-27.4746144, 153.0162995], [-27.4742397, 153.0169996], [-27.4741744, 153.0171226], [-27.4740955, 153.0171443], [-27.4740632, 153.017205], [-27.4738978, 153.0175124], [-27.4738551, 153.0175929], [-27.4737413, 153.0178061]].map(meters);
/** Bulbs from wall to wall and back, hanging a little between them. */
const lane = () => {
  // The lane is tighter on the south side, where the wall projects at two corners.
  const APART = 8, NORTH = 2.35, SOUTH = 1.65, HIGH = 4.7, SAG = 0.75, hooks = [];
  let left = 3, k = 0;
  for (let i = 0; i + 1 < LANE.length; i++) {
    const [a, b] = [LANE[i], LANE[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), way = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
    for (; left < d; left += APART) { const side = k++ % 2 ? NORTH : -SOUTH; hooks.push([a[0] + way[0] * left - way[1] * side, a[1] + way[1] * left + way[0] * side]); }
    left -= d;
  }
  const line = hooks.flatMap((p, i) => { const q = hooks[i + 1]; return q ? [0, 0.25, 0.5, 0.75].map((t) => [...spot([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]), n(HIGH - SAG * 4 * t * (1 - t), 100)]) : [[...spot(p), HIGH]]; });
  return [{ line, step: 0.9, size: 0.24, colors: ["#ffd193", "#ffc27a", "#ffdcae"] }];
};

// ---- The bridges and Queen's Wharf ----

const { bulbs, washes } = made ? JSON.parse(readFileSync(join(made, "strings.json"), "utf8")) : old;
if (!bulbs || !washes) throw Error("Run brisbane-bridges.mjs first and pass its output folder.");
// The two hotel wings share the center of the arcs in brisbane-towers.mjs.
// Take every other corner of the river face. Move it out a little so the
// straight lines between corners clear the glass. Keep the tall gap dark.
if (made) for (const [id, color] of [["w1267671508", "#ffd6ed"], ["w1267671509", "#ff87dd"]]) {
  const { sections } = read(`buildings/${id}.json`);
  const wall = sections.find((s) => s.base === 30 && s.outline.length === 26);
  const roof = sections.find((s) => s.outline.length === 32 && Math.abs(s.top - s.base - 2.9) < 0.01);
  if (!wall || !roof) throw Error("Check the hotel walls and Sky Deck at " + id);
  const average = (ring) => ring.reduce((sum, p) => sum + ground(p), 0) / ring.length;
  const foot = average(sections[0].outline.map(meters));
  const face = (section, shift) => {
    const front = section.outline.slice(0, section.outline.length / 2);
    const arc = front.filter((_, i) => i % 2 === 0 || i === front.length - 1).map(meters)
      .map(([x, y]) => [x + (x + 365) * shift, y + (y + 555) * shift]);
    const lift = foot - average(arc);
    return { outline: arc.map(spot), base: n(lift + section.base, 10), top: n(lift + section.top, 10) };
  };
  washes.push({ ...face(wall, 0.007), color, look: "lines", strength: 0.96 });
  washes.push({ ...face(roof, 0.004), color: "#ffc35e", look: "light", strength: 1.35 });
}
const lights = {
  by: "jernejk",
  sources: ["https://www.brisbane.qld.gov.au/laws-and-permits/laws-and-permits-for-businesses/light-up-brisbane-and-hang-a-bridge-banner/light-up-brisbane", "https://architectureau.com/articles/tactical-urbanism-fish-lane/", "https://brisbaneopenhouse.com.au/a-self-guided-tour-of-fish-lane/", "https://www.openstreetmap.org/way/922464076",
    "https://commons.wikimedia.org/?curid=115749497", "https://commons.wikimedia.org/?curid=158108881", "https://commons.wikimedia.org/?curid=158108880", "https://commons.wikimedia.org/?curid=158108887",
    "https://commons.wikimedia.org/?curid=73409929", "https://commons.wikimedia.org/?curid=128179320", "https://commons.wikimedia.org/?curid=128179319"],
  notes: "The council uses blue and gold on Story Bridge and Victoria Bridge when nobody has booked other colors. The lamps follow the steel on Story Bridge and the girders on Victoria Bridge. The groups fade in place, about twice as fast as on the real bridge. The pattern and spacing are estimates. Photos by jernejk also guided the warm lights on the steel, the pier, the colors on Kangaroo Point Bridge and the lights at Queen's Wharf. Those colors and shapes are estimates. Bridge photos on Wikimedia Commons by Stephen Dann (CC BY-SA 2.0), Steven Penton (CC BY 2.0), Sheba_Also (CC BY-SA 2.0) and Kgbo (CC BY-SA 4.0). The lit floors, their colors and the lamps by the doorway are made up. The Fish Lane bulbs suggest the lighting along the lane.",
  bulbs, washes,
  strings: [...lane(), ...floors],
};
writeFileSync(join(folder, "lights.json"), JSON.stringify(lights));
console.log(`${bulbs.length} rows of lights on bridges, ${floors.length} strings on floors and ${lane()[0].line.length} points over Fish Lane.`);
