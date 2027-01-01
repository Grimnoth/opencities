// Run from the root after brisbane-heritage.mjs. The terrace under the
// Shrine of Remembrance supplies the outline for its circular platform.
// These are ordinary sections in both the far and the close views.
import { writeFileSync } from "node:fs";
import { arc, box, side } from "./london-kit.mjs";
import { capitals, origin, turn } from "./brisbane-squares-terrace.mjs";

const { PI, cos, sin } = Math;
const cream = "#e1cda9", buff = "#c9ab87", white = "#e7e0cf", brick = "#ad6850", iron = "#8c999b", dark = "#484742", glass = "#536570";
const round = (x, v, r, n) => arc([x, v], r, 0, 360, n).slice(0, -1);
const row = (a, b, count) => Array.from({ length: count }, (_, i) => a + (b - a) * i / (count - 1));
const square = (x, v, w) => box(x - w, x + w, v - w, v + w);
const roof = (roof, roofHeight, roofColor) => ({ roof, roofHeight, roofColor });
function building(id, name, at, turn, slug, notes, draw) {
  const a = turn * PI / 180;
  const point = ([x, v]) => [at[0] + (x * sin(a) + v * cos(a)) / 111320, at[1] + (x * cos(a) - v * sin(a)) / (111320 * cos(27.469 * PI / 180))].map(q => +q.toFixed(7));
  const sections = [], add = (plan, base, top, wall, opts = {}) => sections.push({
    outline: plan.map(point), ...(base && { base }), top, wall, windows: "none", roofColor: wall, ...opts,
  });
  draw(add);
  const osm = "https://www.openstreetmap.org/" + (id[0] === "n" ? "node/" : "way/") + id.slice(1);
  const shapeSources = [osm, "https://qhr.detsi.qld.gov.au/asset/?slug=qld-" + slug];
  const out = { id, name, by: "jernejk", notes, shapeSources };
  const body = sections.map(q => JSON.stringify(q)).join(",\n    ");
  writeFileSync("places/au/brisbane/buildings/" + id + ".json", JSON.stringify(out, null, 2).slice(0, -2) + ',\n  "sections": [\n    ' + body + '\n  ]\n}\n');
}

building("n1548316448", "Shrine of Remembrance", origin, turn, "600062-anzac-square-5e61ce",
  "The register describes 18 columns and a height of about 7 m above the terrace. The mapped center and the estimated ring diameter, bands and colors follow the plan and photos. The terrace model carries the tapered shafts and railings.", add => {
    const cream = "#dfbb91", brown = "#c39770", bronze = "#433b32";
    // The mean ground below the outer step is 15.52 m. Three granite
    // courses bring the columns up to the paving at 19.6 m.
    add(round(0, 0, 5.36, 24), 0, 3.73, "#b49276");
    add(round(0, 0, 5.07, 24), 3.73, 3.89, "#e0bd99");
    add(round(0, 0, 4.77, 24), 3.89, 4.05, "#b9916a");
    for (const [x, v] of capitals) add(round(x, v, 0.47, 8), 8.52, 8.86, cream);
    // An open ring with a dark bronze edge. Keep each arc short enough
    // that the inner and outer edges share the same radial joints.
    function band(n, r, w, low, high, color) {
      for (let i = 0; i < n; i++) {
        const a = i * 360 / n, b = (i + 1) * 360 / n;
        add([...arc([0, 0], r, a, b, 36 / n), ...arc([0, 0], w, b, a, 36 / n)], low, high, color);
      }
    }
    band(4, 5.18, 3.93, 8.86, 10.02, brown);
    band(2, 5.29, 3.84, 10.02, 10.51, cream);
    band(2, 5.23, 5.02, 10.51, 10.64, bronze);
    add(round(0, 0, 0.48, 8), 4.05, 5.42, bronze);
    add(round(0, 0, 0.2, 6), 5.42, 6, "#fa8619", { windows: "lit", ...roof("pointed", 0.44, "#ff9f17") });
  });

building("w23579447", "Commissariat Store", [-27.473253, 153.024242], 36.4, "600176-commissariat--802b5b",
  "The plan is measured from OpenStreetMap. The stone store, rendered upper floor and roof follow the heritage register, with heights and colours estimated from photos.", add => {
    const stone = "#af9276", render = "#c6b7a4";
    add(box(-5.95, 5.92, -13.05, 13.05), 0, 7.37, stone);
    add(box(-5.96, 5.93, -13.06, 13.06), 7.37, 11.1, render);
    add(box(-6.23, 6.19, -13.32, 13.32), 11.1, 14.17, white, roof("gable", 2.91, iron));
    add(box(-6.37, -1.3, -4.37, 4.37), 11.03, 13.96, render, { ...roof("gable", 2.63, iron), ridge: "short" });
    for (const x of [-6, 5.94]) {
      for (const v of [-12.82, -4.55, 4.55, 12.82]) add(box(x - 0.2, x + 0.2, v - 0.27, v + 0.27), 0, 11, "#cdb9a0");
      for (const v of row(-11.21, 11.21, 9)) for (const y of [0.84, 4.52, 8.12]) {
        const door = Math.abs(v) < 0.01 && y < 8;
        add(box(x - 0.15, x + 0.15, v - 0.64, v + 0.64), door ? y - 0.82 : y, y + 1.66, door ? dark : glass);
      }
    }
    add(box(-0.85, 0.85, -0.85, 0.85), 13.46, 15.77, dark, roof("pointed", 0.88, iron));
    for (const v of [-6.5, 6.5]) add(box(1.15, 4.39, v - 1.02, v + 1.02), 11.4, 13.88, render, roof("gable", 0.81, iron));
  });

building("w24317203", "Naval Offices", [-27.471885, 153.030652], 40.8, "600101-naval-offices-27b927",
  "The size and street corner follow OpenStreetMap. The heights, porch, cupola and colours are estimated from the heritage register and a photo.", add => {
    const red = "#974e40", ochre = "#cea679";
    add(box(-6.88, 7, -6.67, 6.98), 0, 8.29, brick);
    for (const y of [0.45, 4.08, 7.95]) add(box(-7.04, 7.12, -6.83, 7.08), y, y + 0.24, ochre);
    add(box(-7.34, 7.38, -7.1, 7.39), 8.19, 11.18, buff, roof("pointed", 2.8, red));
    for (const x of [-6.7, 6.79]) for (const v of [-6.46, 6.78]) add(square(x, v, 0.33), 0, 8.23, ochre);
    for (const y of [1, 5.06]) for (const u of [-4.31, -1.7, 1.7, 4.31]) {
      add(box(-7.1, -6.83, u - 0.73, u + 0.73), y, y + 2.36, dark);
      add(box(u - 0.74, u + 0.74, -6.86, -6.6), y, y + 2.36, dark);
    }
    add(box(-9.07, -6.85, -1.54, 4.39), 0, 1.43, ochre);
    add(box(-9.17, -6.78, -1.64, 4.49), 3.77, 4.49, cream);
    for (const v of [-1.26, 4.13]) add(square(-8.74, v, 0.33), 1.43, 3.8, buff);
    add(square(0, 0, 0.66), 10.46, 12.54, dark);
    add(square(0, 0, 0.92), 12.52, 13.36, red, roof("pointed", 0.77, red));
    add(box(2.86, 4.21, 1.05, 2.01), 8.9, 12, brick);
    add(box(2.73, 4.34, 0.92, 2.14), 12, 12.3, buff);
  });

building("w970256042", "Breakfast Creek Hotel", [-27.440755, 153.045683], -8.5, "600057-breakfast-cre-c663fc",
  "The outside boundary follows OpenStreetMap. The two end bays and veranda follow the heritage register, with the roof heights, rear wings and colours estimated from photos.", add => {
    const gold = "#d8b987", zinc = "#879094";
    add(box(-25.84, -5.34, -15.42, 4.46), 0, 10.03, gold, { windows: "separate", roofColor: iron });
    for (const x of [-23.03, -8.11]) {
      add(box(x - 2.95, x + 2.95, -18.08, -12.34), 0, 10.75, gold);
      for (const y of [1, 5.65]) for (const u of [-1.29, 0, 1.29]) add(box(x + u - 0.41, x + u + 0.41, -18.24, -17.98), y, y + 2.84, dark);
      for (const e of [-1, 1]) add(box(x + 2.61 * e - 0.23, x + 2.61 * e + 0.23, -18.32, -17.88), 0, 10.56, brick);
      add(square(x, -15.24, 3.15), 10.74, 11.31, cream);
      // A succession of plain square courses suggests the truncated roof.
      for (let j = 0; j < 6; j++) add(square(x, -15.24, 2.97 - j * 0.23), 11.31 + j * 0.54, 11.85 + j * 0.54, zinc);
      add(square(x, -15.24, 1.92), 14.55, 14.86, dark);
    }
    for (const y of [0.44, 4.72, 9.14]) {
      add(box(-28.06, -25.8, -18.09, 4.48), y, y + 0.31, cream);
      add(box(-20.19, -10.99, -18.05, -15.38), y, y + 0.31, cream);
    }
    for (const v of row(-17.8, 4.14, 7)) add(square(-27.87, v, 0.11), 0, 9.22, white);
    for (const x of row(-19.71, -11.33, 5)) add(square(x, -17.81, 0.14), 0, 9.26, white);
    add(box(-20.09, -11.04, -18.07, -15.18), 9.39, 10.86, gold);
    add(box(-20.17, -10.96, -18.24, -17.86), 4.98, 5.78, white);
    add(box(-23.5, 10.8, 4.39, 21.57), 0, 7.41, brick, { windows: "separate", ...roof("gable", 1.89, zinc) });
    add(box(-5.31, 21.65, -14.1, 4.37), 0, 5.53, buff, { windows: "separate", roofColor: iron });
    add(box(10.76, 21.61, 4.39, 21.56), 0, 5.66, buff, { windows: "separate", roofColor: iron });
    add(box(3.83, 17.46, -19.81, -14), 0, 4.84, buff, { roofColor: white });
    add(box(-10.68, -1.18, -21.56, -18.11), 0, 3.95, cream, { roofColor: "#bdab8f" });
    add(box(21.62, 28.17, -11.26, -1.14), 0, 5.02, cream, { windows: "separate", roofColor: zinc });
  });

building("w24257461", "McWhirters", [-27.457392, 153.034393], -40.4, "600214-mcwhirters-ma-097a9d",
  "The corner and street walls follow OpenStreetMap. The stepped skyline, canopy, window bands and colours are estimated from the heritage register and photos.", add => {
    const corner = [[-36.87, -35.7], [-32.02, -40.7]], red = "#a96549", ochre = "#d39c58";
    const walls = [...corner, [36.62, -41.13], [36.84, 38.94], [-31.4, 41.02], [-36.09, 35.92]];
    add(walls, 0, 17.61, red, { roofColor: "#85817a" });
    const strip = (f, a, b, c, d) => [f.plan(a, c), f.plan(b, c), f.plan(b, d), f.plan(a, d)];
    // Broad bands stand for whole storeys. The two long canopies meet at
    // the stepped corner facing the junction of the shopping streets.
    for (const [i, j] of [[5, 0], [1, 2], [2, 3], [3, 4]]) {
      const f = side(walls[i], walls[j]);
      add(strip(f, 0, f.long, -0.09, 0.17), 16.82, 17.27, dark);
      add(strip(f, 0, f.long, -0.09, i === 1 || i === 5 ? 3.14 : 0.17), 4.25, 4.63, "#605f63");
      add(strip(f, 0.8, f.long - 0.8, -0.08, 0.15), 0.31, 4.14, dark);
      for (const y of [5.32, 9.47, 13.35]) add(strip(f, 0.8, f.long - 0.8, -0.05, 0.16), y, y + 2.71, "#646e71");
    }
    const f = side(...corner), mid = f.long / 2;
    let base = 17.61;
    for (const [r, y] of [[4.68, 20.66], [3.57, 21.73], [2.63, 22.4], [1.68, 23.72]]) {
      add(strip(f, mid - r, mid + r, -5.41, 0.12), base, y, red);
      base = y;
    }
    add(strip(f, -0.19, f.long + 0.19, -0.24, 3.7), 4.32, 5.27, "#48506a");
    add(strip(f, 0.4, f.long - 0.4, -0.1, 0.24), 5.27, 18.75, ochre);
    for (const y of [5.32, 9.47, 13.35]) add(strip(f, 0.73, f.long - 0.73, 0.16, 0.38), y, y + 2.71, glass);
    add(strip(f, mid - 1.27, mid + 1.27, 0, 0.35), 18.99, 23.45, ochre);
  });
