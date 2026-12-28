// The Dane John, a Roman burial mound in the gardens beside the city wall, with the pillar on its top. Its slopes are too steep for the
// map's own ground. Run: node site/scripts/art/canterbury-mound.mjs places/gb/canterbury
// The slopes (canterbury-mound.json) are the bare ground in the Environment Agency's laser scan of 2017. The pillar's shape is estimated.
import { readFileSync } from "node:fs";
import { M, canterbury } from "./canterbury-kit.mjs";

const { at, top, radii, heights } = JSON.parse(readFileSync(new URL("./canterbury-mound.json", import.meta.url), "utf8")), { trim, stone, path, grass } = M;
const d = canterbury(), { k } = d, n = heights[0].length, spot = (i, j) => { const a = ((j % n) * 2 * Math.PI) / n; return [radii[i] * Math.cos(a), radii[i] * Math.sin(a), heights[i][j % n]]; };
for (let j = 0; j < n; j++) {
  d.roof(path, [0, 0, top], spot(0, j), spot(0, j + 1));
  for (let i = 0; i + 1 < radii.length; i++) { d.roof(grass, spot(i, j), spot(i + 1, j), spot(i + 1, j + 1)); d.roof(grass, spot(i, j), spot(i + 1, j + 1), spot(i, j + 1)); }
}
k.turned(stone, 0, 0, [[1.1, top - 0.3], [1.1, top + 0.4], [0.8, top + 0.45], [0.8, top + 1.2], [0.95, top + 1.3]], 8); k.turned(trim, 0, 0, [[0.55, top + 1.3], [0.42, top + 2.9], [0.6, top + 3], [0.05, top + 3.5]], 8);
d.count("mound"); if (process.env.KEEP) process.env.KEEP = "/tmp/w/mound.glb";
await d.place(process.argv[2], { home: at, id: "dane-john-mound", name: "Dane John Mound", building: "n307637169", notes: "The slopes are the bare ground in the Environment Agency's laser scan of 2017. The pillar and the color of the paths are estimated, and the winding path isn't drawn." });
