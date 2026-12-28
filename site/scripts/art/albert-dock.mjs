// The five warehouses of the Royal Albert Dock in Liverpool, as sections: brick walls over an open walkway behind iron columns on the quay, under rows of iron roofs.
// The outlines are OpenStreetMap's, straightened. The roofs are measured from the Environment Agency's laser scan (LIDAR Composite 2022): valleys at 20.3 m and ridges at 22.3 m, about 11.5 m apart.
// Run with: node site/scripts/art/albert-dock.mjs
import { mkdirSync, writeFileSync } from "node:fs";

const BRICK = "#9a5b46", STONE = "#b3a592", IRON = "#8e9497", COLUMN = "#b5563c", SHOPS = "#5a6468";
const EAVES = 20.3, RIDGE = 2, WALK = 4.4, COLUMNS = 4.8, KY = 111320;
const LISTED = "https://britishlistedbuildings.co.uk/101068409-britannia-pavilion-and-the-colonnades-albert-dock-riverside-ward";

/** `from` is where the quay side starts and `along` its direction. `wings` lists each piece as [start, end, depth] in meters. `side` is 1 when the building lies to the left of the quay side, and -1 to the right. */
function warehouse({ id, name, from, along: [a, b], side, wings }) {
  const kx = KY * Math.cos((from[0] * Math.PI) / 180), sections = [], round = (v) => Math.round(v * 100) / 100;
  const spot = ([s, t]) => [+(from[0] + (b * s + a * t * side) / KY).toFixed(7), +(from[1] + (a * s - b * t * side) / kx).toFixed(7)];
  const box = (s0, s1, t0, t1, base, top, look) => sections.push({ outline: [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].map(spot), ...(base > 0 && { base }), top: round(top), ...look });
  const brick = { wall: BRICK, roofColor: IRON, windows: "separate" }, gable = { roof: "gable", roofHeight: RIDGE, wall: BRICK, roofColor: IRON, windows: "none" };
  const deepest = Math.max(...wings.map((w) => w[2]));
  for (const [s0, s1, deep] of wings) {
    box(s0, s1, 0, WALK, COLUMNS, EAVES, brick);
    box(s0, s1, WALK, WALK + 0.5, 0, COLUMNS, { wall: SHOPS, roofColor: IRON, windows: "glass" });
    box(s0, s1, WALK + 0.5, deep, 0, EAVES, brick);
    // The deep wings have a row of roofs from front to back, and the parts between them one along the quay.
    if (deep < deepest * 0.75) box(s0, s1, 0, deep, EAVES, EAVES + RIDGE, gable);
    else { const n = Math.max(1, Math.round((s1 - s0) / 11.5)), wide = (s1 - s0) / n; for (let i = 0; i < n; i++) box(s0 + wide * i, s0 + wide * (i + 1), 0, deep, EAVES, EAVES + RIDGE, gable); }
  }
  // Thick iron columns on the edge of the quay, with a stone beam over them.
  const start = wings[0][0], end = wings.at(-1)[1], n = Math.round((end - start) / 4.7), R = 0.6;
  for (let i = 0; i <= n; i++) {
    const s = Math.min(end - 0.8, Math.max(start + 0.8, start + ((end - start) * i) / n));
    sections.push({ outline: Array.from({ length: 8 }, (_, k) => spot([s + R * Math.cos((k * Math.PI) / 4 + 0.39), 0.75 + R * Math.sin((k * Math.PI) / 4 + 0.39)])), top: COLUMNS, wall: COLUMN, windows: "none" });
  }
  box(start, end, -0.12, 0.3, COLUMNS, COLUMNS + 0.6, { wall: STONE, roofColor: STONE, windows: "none" });
  return [id, { id, name, by: "jasoncartwright", shapeSources: ["https://environment.data.gov.uk/survey", `https://www.openstreetmap.org/way/${id.slice(1)}`, LISTED], notes: "The roofs are measured from the laser scan. The iron columns and the walkway behind them are in the listing, but their size and spacing, and all colors, are estimated.", sections }];
}

const files = [
  { id: "w157514651", name: "Royal Albert Dock", from: [53.4010152, -2.9943047], along: [0.3689, -0.9295], side: -1, wings: [[0, 47.7, 34], [47.7, 75, 18.3], [75, 111.2, 34], [111.2, 138.5, 18.4], [138.5, 174.6, 33.9], [174.6, 202.1, 18], [202.1, 249.5, 33.5]] },
  { id: "w157514652", name: "Britannia Pavilion", from: [53.399149, -2.9930626], along: [0.8843, 0.4669], side: -1, wings: [[0, 15.8, 25.6], [15.8, 63.1, 40.6], [63.1, 91.8, 18], [91.8, 139.2, 40.6]] },
  { id: "w155196210", name: "Atlantic Pavilion", from: [53.3998945, -2.991118], along: [-0.3982, 0.9173], side: -1, wings: [[-32.7, -1.5, 27.5], [-1.5, 21, 15.2], [21, 50, 27.3]] },
  { id: "w155196209", name: "Edward Pavilion", from: [53.4013078, -2.9921667], along: [0.4198, -0.9076], side: 1, wings: [[0.2, 31.6, 29.3], [31.6, 53.7, 16.5], [53.7, 80.5, 28.3]] },
  { id: "w155196214", name: "Merseyside Maritime Museum", from: [53.4013215, -2.9922675], along: [-0.9283, -0.3719], side: -1, wings: [[0, 30.8, 28.6], [30.8, 52.4, 16.1], [52.4, 80.8, 28.3]] },
].map(warehouse);

const folder = "places/gb/liverpool/buildings";
mkdirSync(folder, { recursive: true });
for (const [id, b] of files) writeFileSync(`${folder}/${id}.json`, JSON.stringify(b, null, 1) + "\n");
console.log(files.map(([id, b]) => `${id} ${b.name}: ${b.sections.length} sections`).join("\n"));
