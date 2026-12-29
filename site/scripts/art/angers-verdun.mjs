// node site/scripts/art/angers-verdun.mjs, then npm run roads for Angers.
// Along the bridge from the cathedral bank towards La Doutre. See SOURCES.md.
import { readFileSync, writeFileSync } from "node:fs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { along, glb, shape } from "./tools.mjs";

const folder = "places/fr/angers", { hills } = JSON.parse(readFileSync(folder + "/scene.json"));
const ends = [[47.4728713, -0.557851], [47.4735856, -0.5589408]];
const at = ends[0].map((x, i) => (x + ends[1][i]) / 2);
const [dx, north] = project(at).exact({ lat: ends[1][0], lon: ends[1][1] });
const len = Math.hypot(dx, north), u = dx / len, v = north / len;
const profile = [[0, 21.1], [25, 21.6], [48, 22.1], [66, 22.3], [94, 21.7], [len, 21.05]];
const level = (s) => along(profile, s);
const road = {
  width: 10.6, height: 22.2 - hills.low, ends,
  along: profile.map(([s, h]) => [...ends[0].map((x, i) => +(x + s / len * (ends[1][i] - x)).toFixed(7)), +(h - hills.low).toFixed(2)]),
};
const wall = "stone #847e74", edge = "ashlar #c3b9a2", side = "stone #989085", shade = "stone #665f58", iron = "metal #3c4445";
const g = shape(), width = 5.3, span = len / 8;
// The engine anchors a bridge 20 cm below its road.
const pt = (s, z, h) => [(s - len / 2) * u + z * v, h - 22, z * u - (s - len / 2) * v];
function run(m, x1, x2, z, w, low, high) {
  g.skin(m, [low, high].map((h) => [[x1, z + w / 2], [x2, z + w / 2], [x2, z - w / 2], [x1, z - w / 2]].map(([x, y]) => pt(x, y, level(x) + h))), { base: true });
}

// Eight schist vaults. Their crowns follow the slope of the surveyed road.
for (let i = 0; i < 8; i++) {
  const x = span * (i + 0.5), r = span / 2 - 1.5;
  const arc = (j, z, d = 0) => {
    const a = (j / 20 - 0.5) * Math.PI;
    return pt(x + r * Math.sin(a), z, level(x) - 5.1 + (4.06 + d) * Math.cos(a));
  };
  for (let j = 0; j < 20; j++) {
    g.quad(shade, arc(j, -width), arc(j + 1, -width), arc(j + 1, width), arc(j, width));
    for (const sign of [-1, 1]) {
      const z = sign * width;
      const top = (n) => { const s = x + r * Math.sin((n / 20 - 0.5) * Math.PI); return pt(s, z, level(s) - 0.18); };
      const a = sign > 0 ? j : j + 1, b = 2 * j + 1 - a;
      g.quad(wall, arc(a, z, 0.44), arc(b, z, 0.44), top(b), top(a));
      // Projecting voussoirs follow the vault rather than a flat strip.
      // Return the underside and the shoulder to the masonry.
      const face = z + sign * (j === 9 || j === 10 ? 0.21 : 0.13);
      g.quad(j % 3 ? edge : side, arc(a, face), arc(b, face), arc(b, face, 0.44), arc(a, face, 0.44));
      g.quad(shade, arc(a, z), arc(b, z), arc(b, face), arc(a, face));
      g.quad(side, arc(a, face, 0.44), arc(b, face, 0.44), arc(b, z, 0.44), arc(a, z, 0.44));
    }
  }
  run(side, i * span, (i + 1) * span, 0, 10.65, -0.29, -0.16);
  for (const sign of [-1, 1]) {
    const l = i * span, h = l + span;
    run(edge, l, h, sign * 5.05, 0.95, -0.43, -0.03);
    run(iron, l, h, sign * 5.04, 0.11, 0.91, 1);
    run(edge, l, h, sign * 5.24, 0.36, -0.52, -0.34);
    run(side, l, h, sign * 5.43, 0.15, -0.39, -0.23);
    for (const k of [1, 2, 3]) {
      const s = l + span * k / 4;
      run(iron, s - 0.085, s + 0.085, sign * 5.04, 0.18, 0, 1.03);
      run(iron, s - 0.115, s + 0.115, sign * 5.04, 0.23, 0.95, 1.08);
    }
    run(iron, l, h, sign * 5.04, 0.09, 0.17, 0.24);
    for (let j = 1; j < 32; j++) {
      if (j % 8 === 0) continue;
      const t = l + j * span / 32;
      run(iron, t - 0.034, t + 0.034, sign * 5.04, 0.07, 0, 0.97);
    }
  }
}
for (let i = 0; i <= 8; i++) {
  const x = span * i;
  const ring = (w, d, h) => [[-w, d], [0, d + 1.5], [w, d], [w, -d], [0, -d - 1.5], [-w, -d]].map(([a, b]) => pt(x + a, b, h));
  g.skin(side, [ring(1.5, 5.3, 12.5), ring(1.5, 5.3, level(x) - 4.5)], { cap: false });
  g.skin(edge, [ring(1.5, 5.3, level(x) - 4.5), ring(1.5, 5.3, level(x) - 4.15), ring(1.5, 4, level(x) - 2.7)]);
  run(wall, x - 1.5, x + 1.5, 0, 10.6, -5.6, -0.18);
  for (const sign of [-1, 1]) {
    run(side, x - 0.44, x + 0.44, sign * 5.04, 0.7, -0.3, 0.93);
    run(edge, x - 0.48, x + 0.48, sign * 5.04, 0.79, 0.93, 1.07);
  }
}
const file = ".cache/angers-verdun.glb";
writeFileSync(file, glb(g));
await addLandmark(folder, file, {
  name: "Pont de Verdun", building: "w1182640967", by: "Alexandrevbr", at, road, terrainFit: true,
  source: "https://www.data.gouv.fr/datasets/mns-lidar-hd", license: "CC-BY-4.0",
  notes: "Deck profile from IGN LiDAR HD and axis from OpenStreetMap. Eight openings from the municipal archives, pier dimensions and arch heights from the hydraulic study. Spans, curve, cutwaters, parapets and colours estimated. See SOURCES.md.",
}, console.log);
