// The landmarks of Brasília in simple shapes, because their designers' work is still protected: the National Congress, the TV Tower, the JK Memorial, the Juscelino Kubitschek Bridge and a plain stadium.
//   node site/scripts/art/brasilia.mjs places/br/brasilia
// Run it again after the place is built again. A second run changes nothing.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, shape } from "./tools.mjs";

const folder = process.argv[2], BY = "gonzalolebron", CHECKED = "2026-12-28", OSM = "https://www.openstreetmap.org/way/";
if (!folder) throw new Error("Say which place: node site/scripts/art/brasilia.mjs places/br/brasilia");
const { outlines, roads } = JSON.parse(readFileSync(new URL("brasilia.json", import.meta.url), "utf8"));
const { cos, sin, PI, hypot } = Math, six = (n) => Math.round(n * 1e6) / 1e6;
const from = ([lat, lon]) => (x, y) => [six(lat + y / METERS), six(lon + x / (METERS * cos((lat * PI) / 180)))];
const to = ([lat, lon]) => ([a, b]) => [(b - lon) * METERS * cos((lat * PI) / 180), (a - lat) * METERS];
const middle = (ring) => [0, 1].map((k) => ring.reduce((t, p) => t + p[k], 0) / ring.length);
const circle = (at, r, n = 40, x = 0, y = 0) => Array.from({ length: n }, (_, i) => at(x + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)));
/** The same outline, larger or smaller around its middle. */
const sized = (ring, k) => { const m = middle(ring); return ring.map((p) => p.map((v, i) => six(m[i] + (v - m[i]) * k))); };
const save = (b) => { mkdirSync(join(folder, "buildings"), { recursive: true }); writeFileSync(join(folder, "buildings", `${b.id}.json`), JSON.stringify(b, null, 1) + "\n"); };
const WHITE = "#eceae4", CONCRETE = "#c9c6bd";

save({
  id: "w124198934", name: "National Congress", by: BY, shapeSources: [128360953, 825499922, 825499920].map((w) => OSM + w),
  notes: "Plain slabs, a dome and a bowl in steps, with the outlines and heights that OpenStreetMap gives each part. Designed by Oscar Niemeyer (died 2012), so it stays simple.",
  sections: [
    { outline: outlines[825499920], top: 9.5, wall: "#8fa0a6", windows: "glass", roofColor: WHITE },
    { outline: outlines[825499918], base: 9.5, top: 11, wall: WHITE, roofColor: WHITE, windows: "none" },
    { outline: outlines[128360953], base: 11, top: 21, roof: "dome", roofHeight: 10, wall: WHITE, roofColor: WHITE, windows: "none" },
    { outline: outlines[825499922], base: 11, top: 16, wall: WHITE, roofColor: WHITE, windows: "none" },
    { outline: outlines[825499921], base: 16, top: 20, wall: WHITE, roofColor: WHITE, windows: "none" },
    { outline: outlines[128360954], base: 20, top: 21, wall: WHITE, roofColor: WHITE, windows: "none" },
  ],
});
save({
  id: "w230362386", name: "National Congress, Annex I", by: BY, shapeSources: [230844490, 230844491].map((w) => OSM + w),
  notes: "Two plain towers with the outlines and the 92 m that OpenStreetMap gives them. Wikipedia says 100 m without a source. The short link between them is left out.",
  sections: [230844490, 230844491].map((w) => ({ outline: outlines[w], top: 92, wall: WHITE, roofColor: "#c9c7c1", windows: "bands" })),
});

const TV = "https://en.wikipedia.org/wiki/Bras%C3%ADlia_TV_Tower", tri = outlines[41648342], mid = middle(tri), at = from(mid), corners = tri.map(to(mid)), TOP = 224, STEPS = 18;
save({
  id: "w41648342", name: "TV Tower", by: BY,
  facts: { height: { value: TOP, source: TV, checked: CHECKED } },
  shapeSources: [OSM + 41648342, TV, "https://commons.wikimedia.org/wiki/File:07_12_2023_-_-TBT_Bras%C3%ADlia,_h%C3%A1_36_anos_Patrim%C3%B4nio_Mundial_pela_Unesco_(53381483396).jpg"],
  notes: "The outline is the map's. Wikipedia gives 224 m in all, 25 m for the concrete base and 75 m for the viewing deck. The mast is a lattice, drawn here as a plain tapering prism. Its width and the legs are estimated from a photo. Designed by Lúcio Costa (died 1998), so it stays simple.",
  sections: [
    ...corners.map(([x, y]) => ({ outline: [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([a, b]) => at(x * 0.5 + a, y * 0.5 + b)), top: 17, wall: CONCRETE, windows: "none" })),
    { outline: tri, base: 17, top: 25, wall: CONCRETE, roofColor: "#a9a69e", windows: "bands" },
    ...Array.from({ length: STEPS }, (_, i) => { const y = (k) => 25 + ((TOP - 25) * k) / STEPS; return { outline: sized(tri, 0.17 - (0.15 * i) / STEPS), base: y(i), top: y(i + 1), wall: "#a9b4ba", roofColor: "#a9b4ba", windows: "none" }; }),
    { outline: sized(tri, 0.27), base: 72, top: 75, wall: "#b9bfc1", roofColor: "#a3a8a9", windows: "none" },
  ],
});

const JK = "https://pt.wikipedia.org/wiki/Memorial_JK", foot = from([-15.78461, -47.91316]), square = (r) => [foot(-r, -r), foot(r, -r), foot(r, r), foot(-r, r)];
save({
  id: "w84830646", name: "JK Memorial", by: BY,
  facts: { height: { value: 28, source: JK, checked: CHECKED } },
  shapeSources: [OSM + 84830646, JK, "https://commons.wikimedia.org/wiki/File:07_12_2023_-_-TBT_Bras%C3%ADlia,_h%C3%A1_36_anos_Patrim%C3%B4nio_Mundial_pela_Unesco_(53380562302).jpg"],
  notes: "28 m is the pedestal alone. Its curved top and the statue by Honório Peçanha are left out on purpose, because they are protected works. The pedestal's exact spot and width are estimated from a photo. The low building has the map's outline and height. Designed by Oscar Niemeyer (died 2012), so it stays simple.",
  sections: [
    { outline: outlines[84830646], top: 5.2, wall: WHITE, roofColor: "#dedbd3", windows: "none" },
    { outline: square(1.3), top: 14, wall: CONCRETE, windows: "none" },
    { outline: square(1), base: 14, top: 28, wall: CONCRETE, windows: "none" },
  ],
});

// A plain ring, without the columns around it.
const pitch = from([-15.783513, -47.899374]), ring = (r) => circle(pitch, r, 48), bowl = (r, hole) => { const a = ring(r), b = ring(hole); return [...a, a[0], b[0], ...b.slice(1).reverse(), b[0]]; };
save({
  id: "r3749555", name: "Mané Garrincha Stadium", by: BY, shapeSources: ["https://www.openstreetmap.org/relation/3749555"],
  notes: "A plain gray ring with the sizes and the height of 50 m on OpenStreetMap, without the columns around it, club colors or signs.",
  sections: [{ outline: bowl(135, 60), top: 44, wall: "#b9b6ae", roofColor: "#a8a69f", windows: "none" }, { outline: bowl(154, 50), base: 44, top: 50, wall: "#d8d6cf", roofColor: "#e2e0da", windows: "none" }],
});

// The bridge: the map has its road. Three plain arches cross over it from side to side, without cables.
const BRIDGE = "https://en.wikipedia.org/wiki/Juscelino_Kubitschek_bridge", [north, south] = [roads[44076466], [...roads[44076498]].reverse()];
const heart = middle([...north, ...south]), lines = [north, south].map((l) => l.map(to(heart)));
/** A spot on a line at a share of its length. */
const walk = (line, t) => {
  const long = line.slice(1).map((p, i) => hypot(p[0] - line[i][0], p[1] - line[i][1]));
  let left = t * long.reduce((a, b) => a + b, 0), i = 0;
  while (i < long.length - 1 && left > long[i]) left -= long[i++];
  const k = left / long[i], [a, b] = [line[i], line[i + 1]];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, (b[0] - a[0]) / long[i], (b[1] - a[1]) / long[i]];
};
const LONG = lines[0].slice(1).reduce((t, p, i) => t + hypot(p[0] - lines[0][i][0], p[1] - lines[0][i][1]), 0), SPAN = 240, HIGH = 60, SIDE = 19, s = shape();
/** Meters along the bridge from its middle, and to its side, as east and north. */
const spot = (along, side) => { const [a, b] = lines.map((l) => walk(l, 0.5 + along / LONG)), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; return [x - a[3] * side, y + a[2] * side]; };
for (const [n, middleOf] of [-SPAN, 0, SPAN].entries()) {
  const turn = n % 2 ? -1 : 1, a = spot(middleOf - SPAN / 2 + 4, SIDE * turn), b = spot(middleOf + SPAN / 2 - 4, -SIDE * turn), d = [b[0] - a[0], b[1] - a[1]], l = hypot(...d), u = d.map((v) => v / l), rings = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, w = 2.6 - 1.2 * sin(PI * t), y = (HIGH - w) * 4 * t * (1 - t), rise = ((HIGH - w) * 4 * (1 - 2 * t)) / l, k = hypot(1, rise), x = a[0] + d[0] * t, z = a[1] + d[1] * t;
    // Across the arch, and up from its middle line, at a right angle to it.
    const p = (side, up) => [x - u[1] * side * w - (u[0] * up * w * rise) / k, y + (up * w) / k, -(z + u[0] * side * w - (u[1] * up * w * rise) / k)];
    rings.push([p(1, 1), p(1, -1), p(-1, -1), p(-1, 1)]);
  }
  s.skin("concrete #e6e4de", rings, { base: true });
}
const scratch = mkdtempSync(join(tmpdir(), "ponte-"));
writeFileSync(join(scratch, "ponte.glb"), glb(s));
await addLandmark(folder, join(scratch, "ponte.glb"), { building: "w44076466", name: "Juscelino Kubitschek Bridge", by: BY, at: heart.map(six), source: "https://github.com/william-wei-zhu/opencities", license: "MIT", open: true, notes: "Three plain arches, drawn for OpenCities, without cables, because the design by Alexandre Chan (opened 2002) is protected. Wikipedia gives three spans of 240 m and 60 m for the height. Where they stand along the road, which side each foot is on and their thickness are estimated. The road is the map's own." }, console.log);
rmSync(scratch, { recursive: true });
save({ id: "w44076466", name: "Juscelino Kubitschek Bridge", by: BY, facts: { height: { value: 60, source: BRIDGE, checked: CHECKED } }, notes: "Wikipedia gives 60 m in its table and 61 m in its text, both for the arches." });

const facts = JSON.parse(readFileSync(join(folder, "facts.json"), "utf8"));
facts.w124198934.name = "National Congress";
facts.w230362386.name = "National Congress, Annex I";
facts.w44076466 = { name: "Juscelino Kubitschek Bridge", use: "bridge", wikidata: "Q655018" };
facts.r3749555 = { ...facts.r3749555, name: "Mané Garrincha Stadium", use: "stadium" };
writeFileSync(join(folder, "facts.json"), JSON.stringify(facts));
