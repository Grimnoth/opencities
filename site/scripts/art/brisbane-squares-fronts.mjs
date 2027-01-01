// From the repository root, node site/scripts/art/brisbane-squares-fronts.mjs
// Sections measured along the edges of the two squares and the cathedral.
import { readFileSync, writeFileSync } from "node:fs";
import { checkBuilding, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { box, bays, side } from "./london-kit.mjs";
import { atChurch, churchAngle } from "./brisbane-squares-steps.mjs";
import { origin, turn } from "./brisbane-squares-terrace.mjs";

const folder = "places/au/brisbane", read = file => JSON.parse(readFileSync(folder + "/" + file + ".json"));
const { center } = read("place"), outlines = outlinesOf(read("scene"));
const { PI, sin, cos, round } = Math, K = 111320, east = K * cos(center[0] * PI / 180);
const top = "#978d80", pale = "#f6dfc4", pink = "#cd9f83", dark = "#5b4840";

function building(id, name, at, angle, notes, draw, facts, sources = []) {
  const c = cos(angle * PI / 180), s = sin(angle * PI / 180);
  const point = ([u, v]) => [at[0] + (u * s + v * c) / K, at[1] + (u * c - v * s) / east].map(v => +v.toFixed(7));
  const [ring] = outlines.get(id);
  const plan = ring.map(([x, y]) => {
    const a = x / 2 - (at[1] - center[1]) * east, b = y / 2 - (at[0] - center[0]) * K;
    return [a * c + b * s, b * c - a * s];
  });
  const sections = [], add = (P, base, high, wall, windows = "none", roofColor = wall, roof) => sections.push({
    outline: P.map(point), ...(base && { base: +base.toFixed(3) }), top: +high.toFixed(3), wall, windows, roofColor, ...roof,
  });
  draw(add, plan);
  const shapeSources = ["https://www.openstreetmap.org/way/" + id.slice(1), ...sources];
  const meta = { id, name, by: "jernejk", ...(facts && { facts }), shapeSources, notes };
  const problems = checkBuilding({ ...meta, sections }, id + ".json", { center, outlines });
  if (problems.length) throw Error(problems.join("\n"));
  const rows = sections.map(s => JSON.stringify(s)).join(",\n    ");
  writeFileSync(folder + "/buildings/" + id + ".json", JSON.stringify(meta, null, 2).slice(0, -2) + ',\n  "sections": [\n    ' + rows + '\n  ]\n}\n');
}
const strip = (f, a, b, d, e) => [f.plan(a, d), f.plan(b, d), f.plan(b, e), f.plan(a, e)];

// The two long garden fronts have a shaded arcade below the elevated
// path. The set-back upper windows share pale piers and horizontal sills.
function range(add, f, count, h, wall, trim, podium = 8.9, garden = true) {
  const w = f.long, start = 1.48, step = (w - 2 * start) / count;
  const band = (a, b, lo, hi, out, m, look) => add(strip(f, a, b, -0.16, out), lo, hi, m, look);
  const across = (z, t, out, m) => band(0, w, z, z + t, out, m);
  const glass = "#4a483e", iron = "#493f36", shell = "#f4dfbd", lintel = "#c5a589";
  const low = h - 3.15;
  // A projecting cap above the balustrade, with a darker line under the lip.
  for (const [y, t, out, m] of [[podium - 0.43, 0.41, 0.68, lintel], [podium, 0.24, 0.85, trim],
    [low - 0.23, 0.25, 0.94, trim], [low + 0.05, 0.21, 0.86, shell],
    [h - 0.98, 0.34, 0.61, trim], [h - 0.65, 0.17, 0.87, lintel],
    [h - 0.46, 0.47, 1.22, shell], [h + 0.03, 0.15, 1.37, trim]]) {
    band(-0.15, w + 0.15, y, y + t, out, m);
  }
  if (!garden) {
    // The short return on Adelaide Street keeps the building's own windows.
    for (const x of bays(0, w, count)) band(x - 0.33, x + 0.33, 4.4, h - 0.8, 0.57, trim);
    return;
  }
  band(0, w, 0, 4.64, 0.18, pink);
  band(0, w, 4.6, podium, 0.2, "#d4a68d");
  band(0, w, podium, h, 0.22, wall);
  for (const y of [0.14, 0.58, 4.04, 4.41]) across(y, 0.24, y > 4 ? 1.14 : 0.43, y > 4 ? lintel : dark);
  for (const y of [1.16, 1.93, 2.7, 3.47, 5.41, 6.19, 6.97, 7.75]) across(y, 0.062, 0.248, "#a78169");
  for (const y of [4.96, 5.52]) add(strip(f, 0, w, 0.96, 1.04), y, y + 0.078, iron);
  for (const x of bays(0, w, 2 * count)) add(strip(f, x - 0.082, x + 0.082, 0.88, 1.06), 4.56, 5.56, iron);
  // Each bay has a pair of light jambs and a narrow centre bar in front of
  // the glass. The top row is set behind a small sandstone balustrade.
  const n = round((low - podium) / 3.9), rise = (low - podium) / n;
  const arch = (x, r, z) => {
    band(x - r, x + r, 0.47, z, 0.34, "#353237", "glass");
    for (let i = 0; i < 4; i++) {
      const span = r * Math.sqrt(1 - ((i + 0.37) / 4) ** 2);
      band(x - span, x + span, z + i * 0.22, z + (i + 1) * 0.22, 0.35, "#403a38");
    }
    band(x - r - 0.11, x + r + 0.11, z - 0.12, z + 0.04, 0.46, "#996e56");
    band(x - 0.14, x + 0.14, z + 0.75, z + 1.07, 0.48, trim);
  };
  for (let j = 0; j < n; j++) {
    const z = podium + j * rise;
    across(z + 0.5, 0.19, 0.5, trim);
    across(z + rise - 0.34, 0.12, 0.39, wall);
  }
  across(low + 0.84, 0.15, 0.89, shell);
  for (const [i, x] of bays(start, w - start, count).entries()) {
    const r = Math.min(1.05, step * 0.26);
    if (i % 3 === 0 || i === count - 1) arch(x, r * 1.18, 2.8);
    else band(x - r, x + r, 0.72, 3.73, 0.31, glass, "glass");
    band(x - r, x + r, 5.14, podium - 0.89, 0.32, glass, "glass");
    band(x - 0.075, x + 0.075, 5.14, podium - 0.86, 0.45, iron);
    for (const e of [-1, 1]) {
      const u = x + e * (r + 0.091);
      band(u - 0.096, u + 0.096, podium + 0.24, low - 0.22, 0.39, trim);
    }
    band(x - 0.052, x + 0.052, podium + 0.24, low - 0.22, 0.41, trim);
    for (let j = 0; j < n; j++) {
      const z = podium + j * rise;
      band(x - r, x + r, z + 0.66, z + rise - 0.32, 0.32, glass, "glass");
    }
    band(x - r, x + r, low + 0.26, h - 1.01, 0.34, glass, "glass");
    for (const u of bays(x - r, x + r, 5)) add(strip(f, u - 0.086, u + 0.086, 0.55, 0.77), low + 0.23, low + 0.89, trim);
  }
  for (let i = 0; i <= count; i++) {
    const x = start + i * step;
    const broad = !i || i === count || i === 1 || i === count - 1;
    const r = broad ? 0.62 : 0.36;
    band(x - r, x + r, podium + 0.17, h - 3.02, broad ? 0.72 : 0.46, wall);
    band(x - r - 0.16, x + r + 0.16, low + 0.23, h - 0.74, 0.79, trim);
  }
}
const cream = "#e6c584", light = "#f6dfaa";
const estimate = "The street edges follow OpenStreetMap. The cornice, balustrade, arched openings, heights and colours are estimated from street photos.";
building("w141456051", "Anzac Square Arcade", origin, turn, estimate, (add, plan) => {
  add(plan, 0, 5, dark, "separate");
  add(plan, 5, 9, pink, "separate");
  add(plan, 9, 27.25, cream, "separate", top);
  const front = side([-34.95, -69.77], [-35.82, -19.83]);
  range(add, front, 12, 27.52, cream, light);
  range(add, side([-100.84, -70.88], [-34.95, -69.77]), 16, 27.52, cream, light, 8.9, false);
});
building("w90723937", "Hotel Adina", origin, turn, estimate, (add, plan) => {
  add(plan, 0, 4.28, dark, "separate");
  add(plan, 4.28, 8.7, pink, "separate");
  add(box(-101, -43.1, -19.83, 11.43), 8.7, 26.91, cream, "separate", top);
  add(box(-43.1, -35.88, -11.67, 11.4), 8.7, 26.91, cream, "separate", top);
  range(add, side([-35.86, -11.67], [-35.91, 11.4]), 5, 27.07, cream, light, 8.7);
  range(add, side([-43.12, -19.82], [-43.12, -11.67]), 2, 26.95, cream, light, 8.7);
});
building("w90723941", "232 Adelaide Street", origin, turn, estimate, (add, plan) => {
  const salmon = "#e4c1ae";
  add(plan, 0, 4.58, "#6a5550", "separate");
  add(plan, 4.58, 9, pink, "separate");
  add(plan, 9, 27.46, salmon, "separate", top);
  range(add, side([32.78, -17.09], [34.52, -69.09]), 12, 27.72, salmon, pale);
  range(add, side([34.52, -69.09], [59.36, -69.2]), 6, 27.72, salmon, pale, 8.9, false);
});

// The hotel's dark blue shaft sits to one side of the square's axis.
// The window grid shares its horizontal sills and vertical piers.
building("w26252651", "Sofitel Brisbane Central", origin, turn,
  "The outline and 95 m height follow OpenStreetMap. The blue shaft, window spacing and deep parapet are estimated from street photos.", (add, plan) => {
    const white = "#e9e2d3", edge = "#dcd5c6", blue = "#203357", pane = "#384359";
    const f = side([-22.05, 94.45], [37.43, 95.74]);
    const bar = (a, b, low, high, depth, m) => add(strip(f, a, b, -1.14, depth), low, high, m);
    add(plan, 0, 11.8, "#786d64", "bands");
    add(plan, 11.8, 86.9, white, "separate");
    add(plan, 86.9, 95, white, "none", "#ada89f");
    bar(0, f.long, 11.8, 94.91, 0.12, white);
    bar(14.12, 24.98, 11.8, 87.21, 0.4, blue);
    bar(14.12, 24.98, 88.15, 89.4, 0.26, blue);
    for (const [l, r, groups] of [[0.95, 8.49, 1], [26.18, f.long - 1.09, 4]]) {
      bar(l, r, 12, 83.24, 0.21, pane);
      bar(l, r, 84.15, 86.95, 0.22, blue);
      for (let i = 1; i < groups * 4; i++) {
        const x = l + (r - l) * i / (groups * 4);
        const w = i % 4 === 0 ? 0.54 : i % 2 === 0 ? 0.35 : 0.165;
        bar(x - w, x + w, 11.94, i % 4 === 0 ? 87.35 : 83.44, 0.4, white);
      }
      for (let i = 0; i < 22; i++) {
        const z = 12 + 3.24 * i;
        bar(l, r, z, z + 1.11, 0.34, edge);
      }
    }
  });

// Dark glass, fins and bands on the west side of Post Office Square.
// The three wide ribs at the clipped corner face the memorial gardens.
building("w141318819", "ADC Building", origin, turn,
  "The height is published and the clipped corners follow OpenStreetMap. The fins, bands and lobby are estimated from street photos. Kept plain, because the design may still be protected.", (add, ring) => {
    const shrink = k => ring.map(([u, v]) => [-39 + k * (u + 39), -117 + k * (v + 117)]);
    const navy = "#22344c", metal = "#26282b", stone = "#c3b39b";
    add(shrink(0.92), 0, 6.86, "#283646", "glass");
    add(shrink(1.013), 6.83, 7.55, "#ad8860");
    add(ring, 7.55, 104.9, navy, "glass", metal);
    add(shrink(0.91), 104.9, 109, "#5c6263", "bands");
    // The north and east sides alternate dark mullions with a few pale piers.
    for (const [i, n] of [[0, 15], [4, 15], [5, 4]]) {
      const f = side(ring[i], ring[(i + 1) % ring.length]);
      const rail = (lo, h, width, m) => add(strip(f, 0, f.long, -0.12, width), lo, lo + h, m);
      rail(6.81, 1.02, 1.4, "#534636");
      rail(7.8, 0.59, 0.61, metal);
      rail(103.1, 1.98, 0.48, stone);
      for (let j = 0; j < 26; j++) {
        const z = 9.2 + j * 3.57;
        rail(z, 0.48, 0.2, i === 5 ? "#213042" : "#545254");
      }
      for (let j = 0; j <= n; j++) {
        if (j === n && i !== 0) continue;
        const x = j * f.long / n, broad = i === 5 || j % 5 === 0;
        const w = broad ? 0.44 : 0.127;
        add(strip(f, x - w, x + w, -0.18, broad ? 0.78 : 0.48), 7.62, 104.87, broad ? stone : metal);
      }
    }
  }, { height: { value: 109, source: "https://www.skyscrapercenter.com/building/adc-building/13360", checked: "2026-12-31" } });

// The opposite tower is a stack of pale projecting slabs above a glass base.
building("w141453889", "HSBC", origin, turn,
  "The height is published and the eight sides follow OpenStreetMap. The slabs, window bands and roof are estimated from street photos. Kept plain, because the design may still be protected.", (add, ring) => {
    const floor = k => ring.map(([u, v]) => [41 + k * (u - 41), -164 + k * (v + 164)]);
    add(floor(0.92), 0, 7.55, "#464442", "glass");
    add(ring, 7.55, 99.1, "#2a2a2e", "glass", "#7e776d");
    for (let i = 0; i < 24; i++) {
      const y = 7.55 + i * 3.8;
      add(floor(1.046), y, y + 1.62, "#d0b499");
    }
    for (const i of [3, 4, 5, 6]) {
      const f = side(ring[i], ring[i + 1]);
      add(strip(f, -0.32, 0.32, -0.15, 0.66), 7.44, 99.18, "#947b6d");
    }
    add(floor(1.045), 98.69, 100.53, "#dac3aa");
    add(floor(0.94), 100.53, 104, "#bdab92", "none", "#827a6f");
  }, { height: { value: 104, source: "https://www.skyscrapercenter.com/building/hsbc-centre/13324", checked: "2026-12-31" } });

building("w141453900", "Brisbane Club Tower", origin, turn,
  "The plan and 93 m height follow OpenStreetMap. The dark glass, lobby recess and top storey are estimated from street photos.", (add, plan) => {
    const inset = t => plan.map(([x, y]) => [31 + (x - 31) * t, -118 + (y + 118) * t]);
    add(inset(0.87), 0, 6.32, "#4b4b45", "glass");
    add(plan, 6.32, 6.92, "#a69b85");
    add(plan, 6.92, 90.23, "#181b18", "glass", "#464d4c");
    for (const f of [side([39.81, -99.17], [26.68, -99.17]), side([26.68, -99.17], [22.85, -104.45]),
      side([22.85, -104.45], [23.09, -133.51])]) {
      for (const x of bays(0, f.long, round(f.long / 2.17))) add(strip(f, x - 0.23, x + 0.23, -0.11, 0.23), 6.91, 90.32, "#272e2c");
      add(strip(f, 0, f.long, -0.17, 0.32), 6.96, 8.01, "#353c3b");
    }
    add(inset(0.84), 90.23, 93, "#5b615e", "bands");
  });

// The bronze mirror seen behind Saint Stephen's. Keep the recess on the
// north-west side of the lobby so the forecourt tree stands in the open.
building("w24317212", "AMP Place", center, 0,
  "The 135 m height is published and the plan follows OpenStreetMap. The gold glass, recessed lobby, fins, bands and roof are estimated from open photos and street photos. Kept plain, because the design may still be protected.", (add, ring) => {
    const lobby = ring.map(([x, y]) => x < 77 && y > -18 ? [x + 3.5, y - 3.5] : [x, y]);
    const cap = t => ring.map(([x, y]) => [83 + (x - 83) * t, -21 + (y + 21) * t]);
    add(lobby, 0, 8.32, "#63523f", "glass");
    add(ring, 8.32, 131.83, "#b06f1c", "glass", "#907a63");
    const bronze = "#d3994b", deep = "#41352d", edge = "#c38f51";
    const face = i => side(ring[i],ring[(i+1)%ring.length]);
    // Plain fins and bands on the chamfered glass block.
    for (const i of [0,2,9,11,13,20]) {
      const f = face(i), n = round(f.long/3.74);
      for (const x of bays(0, f.long, n)) add(strip(f,x-0.11,x+0.11,-0.12,0.135),8.34,131.89,bronze);
    }
    for (const z of bays(8.36,131.69,37)) add(cap(1.008),z,z+0.21,"#d19f5c");
    for (const i of [6,17]) {
      const f=face(i);
      add(strip(f,0,f.long,-0.18,0.15),8.29,131.96,edge);
    }
    add(cap(1.006), 8.22, 8.71, deep);
    add(cap(0.951), 131.8, 134.64, "#d7c5a4", "none", "#907f6b");
    add(cap(0.65), 134.64, 135, "#7b6e62");
    // A plain slab over the entrance.
    const f=face(9), m=f.long*0.45;
    add(strip(f,m-3.46,m+3.46,-0.12,2.6),3.83,4.32,"#403b3d");
  }, { height: { value: 135, source: "https://www.skyscrapercenter.com/building/amp-place/13349", checked: "2027-01-01" } },
  [
    "https://commons.wikimedia.org/wiki/File:AMP_Place,_Brisbane_Entrance.jpg",
    "https://commons.wikimedia.org/wiki/File:AMP_Place,_Brisbane,_2024,_01.jpg",
    "https://commons.wikimedia.org/wiki/File:AMP_Place,_Brisbane_04.jpg",
    "https://commons.wikimedia.org/wiki/File:Waterfront_Place_and_AMP_Building_from_Eagle_St_Brisbane_P1230223.jpg",
  ]);

building("w140808721", "Cathedral House", atChurch, churchAngle,
  "The plan and 45 m height follow OpenStreetMap. The overhang, bands of dark windows and brown concrete are estimates from street photos.", (add, ring) => {
    const beige = "#be9d7d", pale = "#ddbd9b", glass = "#353131";
    // The recessed corner continues around from Elizabeth Street.
    const under = [[-34.76, -86.62], [-4.28, -86.73], [-4.33, -75.39], [11.62, -75.39],
      [11.39, -55.92], [-14.98, -55.62], [-14.98, -70.56], [-34.72, -70.56]];
    add(under, 0, 24.36, beige, "bands", beige);
    add(box(-33.94, -32.18, -57.52, -55.92), 0, 24.65, pale);
    add(ring, 24.36, 42.29, beige, "none", top);
    for (const f of [side([-34.71, -55.44], [-34.76, -86.62]), side([11.39, -55.92], [-34.71, -55.44])]) {
      const span = (a, b, lo, hi, w, c) => add(strip(f, a, b, -0.16, w), lo, hi, c);
      const w = f.long;
      const n = round((w - 1) / 7.45);
      for (const h of [24.73, 28.55, 32.37, 36.19, 40.01]) {
        span(-0.15, w + 0.15, h - 0.25, h + 0.28, 0.49, pale);
        for (let i = 0; i < n; i++) {
          const p = i => 0.34 + (w - 0.68) * i / n;
          if (i === 0 && w > 40 && h < 36) continue;
          span(p(i) + 0.33, p(i + 1) - 0.33, h + 0.62, h + 2.19, 0.13, glass);
        }
      }
      for (let i = 0; i <= n; i++) {
        const p = 0.34 + (w - 0.68) * i / n;
        span(p - 0.29, p + 0.29, 24.21, 42.34, 0.34, beige);
      }
    }
    // Deep beams show the change of depth even from below the overhang.
    for (const x of bays(-34.64, -15.14, 9)) add(box(x - 0.22, x + 0.22, -70.69, -55.57), 23.74, 24.44, pale);
    for (const v of bays(-70.39, -55.51, 8)) add(box(-34.49, -14.67, v - 0.18, v + 0.18), 23.77, 24.46, beige);
    add(box(-24.6, -1, -77, -61.4), 42.29, 45, "#776963", "bands");
  });

building("w108179964", "Francis Rush Centre", atChurch, churchAngle,
  "The plan follows OpenStreetMap. The canopy curve, eaves height and glass wall are estimated from street photos.", (add, ring) => {
    const white = "#f9f5e5", brown = "#574139", shade = "#bdb09a";
    add(ring, 0, 6.35, "#b8ad99", "separate", shade);
    add(box(-4.35, 44, 30.28, 31.22), 0, 5.8, "#56483c", "glass");
    // Shallow barrel over the path, with a dark line at each end.
    const x0 = -13.53, x1 = 39, n = 12;
    const v = i => 19.98 + 13.82 * i / n, h = i => 5.26 + 1.89 * sin(PI * i / n);
    for (let i = 0; i < n; i++) {
      const base = Math.min(h(i), h(i + 1)), peak = Math.max(h(i), h(i + 1));
      const slope = { roof: "slope", slopeToward: i < n / 2 ? 229 : 49, roofHeight: peak - base };
      add(box(x0, x1, v(i), v(i + 1)), base - 0.29, peak, white, "none", white, slope);
      for (const x of [x0, 0.01, 14, 27, x1]) {
        add(box(x - 0.1, x + 0.1, v(i), v(i + 1)), base - 0.45, peak - 0.17, shade, "none", shade, slope);
      }
    }
    for (const x of bays(x0, x1, 9)) {
      add(box(x - 0.129, x + 0.129, 22.18, 22.44), 0, 5.2, brown);
      add(box(x - 0.15, x + 0.15, 30.06, 30.53), 0, 6.17, brown);
    }
    add(box(x0, x1, 19.92, 20.16), 5.06, 5.31, shade);
    add(box(-4.31, 44, 29.99, 30.51), 3.69, 3.96, brown);
  });

building("w108180092", "Mercy House", atChurch, churchAngle,
  "The plan, three storeys and hipped roof follow OpenStreetMap. The verandas, heights and colours are estimated from street photos.", add => {
    const ochre = "#ccab70", cream = "#ecd299", chalk = "#f4e0b4", tin = "#e5dfce";
    add(box(33.2, 51.9, -52.94, -43.9), 0, 10.17, "#927649", "separate", tin);
    add(box(46.26, 52.75, -55.65, -38.18), 0, 10.15, ochre, "separate", tin);
    add(box(30.31, 53.02, -53.1, -41.1), 8.18, 11.4, cream, "none", tin, { roof: "pointed", roofHeight: 3 });
    add(box(34.08, 49.69, -51.22, -43.56), 9.43, 14.41, cream, "separate", tin, { roof: "pointed", roofHeight: 2.29 });
    for (const f of [side([46.49, -41.55], [30.63, -41.55]), side([30.63, -41.55], [30.63, -52.94])]) {
      const n = round(f.long / 3.18), w = f.long / n;
      for (let i = 0; i <= n; i++) {
        add(strip(f, i * w - 0.18, i * w + 0.18, -0.34, 0.1), 0, 8.39, ochre);
      }
      for (const z of [0, 4.05]) {
        add(strip(f, 0, f.long, -2.78, 0.23), z + 3.91, z + 4.22, chalk);
        for (let i = 0; i < n; i++) for (const e of [-1, 1]) {
          const x = i * w + (e > 0 ? w - 0.55 : 0.18);
          add(strip(f, x, x + 0.37, -0.35, 0.08), z + 3.31, z + 3.95, cream);
        }
      }
      add(strip(f, 0, f.long, -0.15, 0.08), 4.23, 5.03, cream);
    }
  });
