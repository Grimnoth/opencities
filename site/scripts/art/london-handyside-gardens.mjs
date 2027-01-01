// node --experimental-strip-types site/scripts/art/london-handyside-gardens.mjs
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const at = [51.5362, -0.123], k = grounds("gb/london", at);
// OpenStreetMap ways in metres east and north of `at`. Pull back the sides where
// the paths meet or cross the mapped green, especially at the north fork.
const beds = {
  581001325: [
    [-2.54,11.24],[-1.76,11.51],[-1.28,12.06],[1.43,16.72],[2,17.72],[2.15,18.29],[2.53,18.82],[3.71,19.26],[4.84,19.48],[5.74,20.28],
    [6.15,22.62],[6.58,28.12],[6.84,32.06],[6.42,36.11],[6.07,38.41],[5.47,42.1],[4.59,42.01],[4.48,40.4],[3.68,38.81],[2.35,37.63],
    [0.66,37.04],[0.31,37.01],[-1.09,37.26],[-2.63,38.17],[-3.71,39.65],[-4.01,40.45],[-4.12,41.4],[-4.74,41.32],[-3.79,12.07],[-3.28,11.48],
  ],
  581001326: [
    [7.39,-18.62],[8.09,-19.08],[8.65,-19.18],[9,-18.61],[9.05,-17.82],[9,-13.04],[8.83,-9.01],[7.48,-3.07],[7.2,-1.12],[7.19,0.67],
    [7.75,6.45],[9.12,16.89],[8.74,21.43],[8.53,21.79],[8.28,21.91],[8.12,21.73],[8.03,21.37],[7.72,19.86],[7.37,19.49],[6.24,16.33],
    [6.17,14.09],[6.42,12.42],[6.26,10.61],[2.43,4.24],[1.79,3.36],[0.99,2.83],[0.52,2.46],[-0.15,1.81],[-0.68,1.31],[-1.02,0.61],
    [-1.13,0.26],[-1.23,-0.41],[-1.05,-1.59],[-0.86,-2.19],[-0.35,-4.17],[0.42,-7.21],[0.83,-8.57],[4.15,-13.78],[6.56,-17.47],[7.12,-18.47],
  ],
  581001327: [
    [5.48,-30.6],[7.11,-33.2],[7.42,-33.47],[7.92,-33.47],[8.36,-32.9],[8.55,-32.56],[8.85,-31.74],[8.96,-29.51],
    [8.7,-27.7],[8.59,-27.15],[8.16,-25.83],[6.98,-23.31],[6.33,-22.02],[4.88,-19.51],[1.24,-13.66],[-0.73,-10.22],
    [-1.09,-9.7],[-1.37,-9.55],[-1.8,-9.81],[-1.92,-10.31],[-1.55,-13.89],[-0.39,-18.55],[0.96,-22.12],[3.35,-26.96],
  ],
  598192364: [
    [-4.16,-35.11],[-4.59,-35.27],[-5.2,-36.17],[-5.88,-37.14],[-7.31,-40.42],[-8.16,-41.74],[-9.4,-43.03],[-10.77,-44.16],
    [-13.37,-45.66],[-13.54,-46.25],[-13.08,-46.53],[-12.41,-46.8],[-11.31,-46.94],[-9.92,-46.69],[-8.48,-45.98],[-6.89,-44.73],
    [-5.49,-43.3],[-4.32,-41.7],[-3.6,-40.1],[-3.15,-38.37],[-3.07,-37.43],[-3.25,-36.52],[-3.44,-36.08],[-3.78,-35.38],
  ],
  598192365: [
    [3.03,-40.3],[1.66,-41.24],[0.41,-42.05],[-0.74,-42.98],[-1.35,-44.23],[-1.43,-44.76],[-1.34,-45.37],[-0.86,-45.76],[-0.25,-45.82],
    [6.4,-44.31],[6.85,-43.92],[6.87,-43.7],[6.73,-43.35],[6.28,-42.1],[5.82,-41.4],[5.23,-40.82],[4.43,-40.34],[3.61,-40.18],
  ],
  598192366: [
    [4.03,-33.08],[2.74,-30.32],[1.13,-27.13],[-0.82,-22.26],[-1.18,-21.97],[-1.52,-22.31],[-0.51,-30.57],[-0.31,-31.46],[0.35,-34],
    [0.82,-36.78],[1.44,-37.57],[1.78,-37.83],[2.36,-38.05],[2.66,-37.96],[3.22,-37.36],[3.69,-36.82],[4.3,-35.74],[4.39,-34.71],
  ],
};

// Wibio's low folded steel edges and the taller planting behind them (see London's SOURCES.md).
const leaves = ["planting #547338", "planting #728449", "planting #849270", "planting #486435"];
for (const ring of Object.values(beds)) {
  k.curb([...ring, ring[0]], { m: "metal #874b32", h: 0.36, thick: 0.06 });
  k.cover(ring, { m: leaves, soil: "dull #49372c", h: 0.31, step: 0.78, high: 0.48 });
}

const dir = mkdtempSync(join(tmpdir(), "handyside-"));
try {
  const file = join(dir, "handyside.glb");
  k.save(file);
  await addLandmark("places/gb/london", file, {
    name: "Handyside Gardens", building: "w581001325", at, by: "andyszy", open: true, land: true, terrainFit: true,
    source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", credit: "OpenStreetMap contributors",
    notes: "Six raised beds drawn in site/scripts/art/london-handyside-gardens.mjs from OpenStreetMap outlines, inset where paths overlap. Weathering steel and planting from Wibio and Dan Pearson Studio. Rim height and thickness, colours, plant heights and spacing are estimates. Trees are the map's own.",
  }, console.log);
} finally {
  rmSync(dir, { recursive: true });
}
