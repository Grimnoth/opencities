// The park around the Museum of Islamic Art in Doha: paths, promenade, forecourt, drive and fountains, the sea wall with its steps, and lamp posts.
// The lines are from OpenStreetMap, saved in doha-park.json. Widths, heights, colors and the spots of the lamps are estimates from openly licensed photos on Wikimedia Commons:
// "Islamic Museum Doha - panoramio" (13), (27) and (33), and "Doha Chorniche, Qatar - panoramio (3)", all CC BY 3.0.
// Run with: node site/scripts/art/doha-park.mjs
import { PROMENADE } from "../../../packages/opencities/src/builder/cities/qa-doha.mjs";
import { beside, map, sheet, spots, tidy } from "./doha-kit.mjs";

// The builder sinks every corner of a model up to 0.3 m high to 0.3 m under the ground, so that buildings don't float on a slope.
// The ground hides nothing on a flat map, so sunken paving still shows, flush with the lawn. What lies on top of it is higher, so they never flicker.
// The viewer draws a model's own shadow over anything that low, and darkens everything near the ground, so these colors are lighter and warmer than the real thing.
const PAVING = "#fff0d2", SETTS = "#d8c4a8", BED = "#a8705c", RIM = "#98918a", WATER = "#68a7b5", CONCRETE = "#d9d2c4", ASPHALT = "#8d8a86", POLE = "#5f6468", LAMP = "#e9e4d6 lit";
const PAVED = -0.5, LAID = -0.3, PATH = 3, DRIVE = 3.8;
const s = sheet();

/** A basin: a low stone rim with water inside it. */
function basin(ring) {
  const middle = [0, 1].map((k) => ring.reduce((n, p) => n + p[k], 0) / ring.length), rim = 0.6, water = 0.5;
  const inner = ring.map((p) => { const l = Math.hypot(p[0] - middle[0], p[1] - middle[1]); return [0, 1].map((k) => p[k] + ((middle[k] - p[k]) * 0.6) / l); });
  s.sides(ring, RIM, 0, rim);
  ring.forEach((p, i) => { const j = (i + 1) % ring.length; s.tri(RIM, [...p, rim], [...ring[j], rim], [...inner[j], rim], true); s.tri(RIM, [...p, rim], [...inner[j], rim], [...inner[i], rim], true); });
  s.area(inner, WATER, water);
}

// ---------------------------------------------------------------- Paving
// The promenade reaches from the water to the path along the park, with the pier at its north end.
const { water, park, shore } = map.promenade;
s.area([...shore, ...[...park].reverse()], PAVING, PAVED);
s.area([[139.7, -62.2], [167.4, -50.4], [171, -77], [150, -80], [139, -70]], PAVING, PAVED);
s.band(water, 4, PAVING, PAVED);
s.band(park, PATH, PAVING, PAVED);
// The palms stand in beds of low red plants.
for (const row of PROMENADE) s.band(row, 2, BED, LAID);
// The forecourt lies between the shore and the start of the palms.
s.area([[-1, -165], [57, -165], [57, -98], [-1, -98]], PAVING, PAVED);
// The two walks between the rows of palms along the drive, which stop short of the palms.
s.band([[18, -164], [16, -311]], 4, PAVING, PAVED);
s.band([[41, -164], [39, -311]], 4, PAVING, PAVED);
for (const line of Object.values(map.paths)) s.band(line, PATH, PAVING, PAVED);
for (const line of Object.values(map.drives)) s.band(line, DRIVE, SETTS, LAID);
for (const ring of Object.values(map.fountains)) basin(ring);
// The car park. Its canopies are in doha-canopies.mjs.
s.area(map.parking, ASPHALT, PAVED);

// ---------------------------------------------------------------- Sea wall and steps
// On this map the land and the water are level, so the wall can't drop to the sea. Its top is drawn as a low edge, and the long curved steps above it as two ledges.
const arc = tidy(shore.slice(shore.findIndex(([x]) => x === 113.3), shore.findIndex(([x]) => x === 167.4) + 1)), BAY = [290, 130];
/** The arc moved away from the bay, onto the land. */
const inland = (by) => { const [a, b] = [beside(arc, by), beside(arc, -by)], far = (l) => l.reduce((n, p) => n + Math.hypot(p[0] - BAY[0], p[1] - BAY[1]), 0); return far(a) > far(b) ? a : b; };
s.wall(inland(0.5), 0.8, CONCRETE, 0.5);
for (const by of [5, 7]) s.wall(inland(by).slice(3, -3), 0.6, CONCRETE, 0.4);
// The parapet along the museum's shore leaves both bridges open.
s.wall([[-1.7, -311], [-1.7, -95.6], [16.4, -95.5]], 0.5, CONCRETE, 0.9);
s.wall([[38.6, -95.3], [61.8, -95], [94.2, -81.6], [129.3, -67.4]], 0.5, CONCRETE, 0.9);

// ---------------------------------------------------------------- Lamp posts
const TALL = 5, all = [...Object.values(map.paths), ...Object.values(map.drives), water, park], lamps = [];
/** How far a spot is from a line. */
const apart = ([x, y], line) => Math.min(...line.slice(1).map((b, i) => { const a = line[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y); }));
for (const id of ["149997799", "1319864471", "149997802", "769723488", "149997813", "397127117", "1320082618", "149997801"]) for (const { at, on } of spots(tidy(map.paths[id]), 24)) {
  const side = [-on[1], on[0]], spot = [at[0] + side[0] * 2.1, at[1] + side[1] * 2.1];
  // None stands on another path, or close to the last lamp.
  if (all.some((l) => apart(spot, l) < 1.9) || lamps.some((l) => Math.hypot(l[0] - spot[0], l[1] - spot[1]) < 14)) continue;
  lamps.push(spot);
  s.post(spot, 0.2, POLE, 0, TALL);
  // A short flat arm reaches over the path.
  const tip = [spot[0] - side[0] * 1.1, spot[1] - side[1] * 1.1], arm = [...beside([spot, tip], 0.15), ...beside([spot, tip], -0.15).reverse()];
  s.block(arm, POLE, TALL, TALL + 0.15);
  // Only upright faces glow after dark, so the lamp is a thin box under the arm.
  s.block(arm, LAMP, TALL - 0.2, TALL);
}

s.save({
  id: "museum-of-islamic-art-park-ground", name: "Museum of Islamic Art Park", way: 149997793, spot: [230, -20], hollow: true, used: "Paths, paving, fountains and shore of Museum of Islamic Art Park",
  notes: "Drawn in code by site/scripts/art/doha-park.mjs. The lines of the paths, the drive, the shore, the palm beds and the fountains are from OpenStreetMap. Widths, heights, colors and the spots of the lamp posts are estimated from openly licensed photos. The sea wall is only its top edge, because the map has no drop to the water.",
});
