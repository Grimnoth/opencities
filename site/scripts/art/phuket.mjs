// Three simple shapes for Phuket: the round base of the Big Buddha, the chedi of Wat Chalong, and the lighthouse on Promthep Cape.
// All three are modern, so they are plain forms in plain colors, without carvings, figures or painted patterns. The statue itself is left out on purpose.
// Run with: node site/scripts/art/phuket.mjs places/th/phuket GITHUB_USERNAME [base|chedi|lighthouse]
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, rect, round, shape } from "./tools.mjs";

function drawBase() {
  const g = shape();
  g.skin("paint #dcd9d1", [round(12, -2, 48), round(12, 7, 48)]);
  return g;
}

/** A hall, a smaller block on its roof, and a tapering spire. */
function drawChedi() {
  const g = shape(), cream = "paint #dfcab4", gold = "paint #c79a3a";
  g.box(cream, 0, 0, 18, 18, -1.5, 17.5);
  g.box(cream, 0, 0, 8.4, 8.4, 17.5, 26.5);
  g.skin(gold, [[26.5, 7.8], [32.5, 6.6], [51, 2.1], [60, 0.1]].map(([y, w]) => rect(0, 0, w, w, y)));
  return g;
}

/** A hall with a sloping roof, and a round tower with its lamp. */
function drawLighthouse() {
  const g = shape(), gray = "paint #8d8f90";
  g.box("paint #55585a", 0, -1, 10.4, 12, -1.5, 1.6);
  g.skin(gray, [rect(0, -1, 7.8, 12, 1.6), rect(0, -1, 7.8, 12, 6), rect(0, -1, 4.8, 6, 10.4)]);
  g.skin("paint #a3a8a8", [round(2.3, 9.6, 24), round(1.6, 15.2, 24)]);
  g.skin("paint #c99a35", [round(1.6, 15.2, 24), round(1.6, 16.9, 24)]);
  g.skin("lamp #f3ecd0", [round(0.7, 16.9, 24), round(0.7, 19, 24)]);
  return g;
}

const DRAWN = "A simple shape, drawn in code by site/scripts/art/phuket.mjs.", REST = "The other sizes and the colors are estimates.";
/** `facing` is the compass direction of the front. */
const ALL = {
  base: { draw: drawBase, facing: 90, o: { id: "big-buddha", name: "Big Buddha", building: "w242673270", at: [7.82773, 98.31281], source: "https://www.openstreetmap.org/way/242673270", notes: `${DRAWN} Only the plain round base is drawn. The statue was begun in 2002 and may be protected by copyright, so please don't add it. The base's size and color are estimates.` } },
  chedi: { draw: drawChedi, facing: 114, o: { id: "wat-chalong-chedi", name: "Wat Chalong", building: "w242673273", at: [7.846415, 98.337852], source: "https://www.openstreetmap.org/way/242673273", notes: `${DRAWN} The chedi is from 2001 and may be protected by copyright, so please keep it plain. The height of 60 m is from https://phuket101.net/wat-chalong. ${REST}` } },
  lighthouse: { draw: drawLighthouse, facing: 90, o: { id: "promthep-lighthouse", name: "Promthep Cape Lighthouse", building: "w488226202", at: [7.761978, 98.305625], source: "https://www.openstreetmap.org/way/488226202", notes: `${DRAWN} The lighthouse is from 1996 and may be protected by copyright, so please keep it plain. The height of 19 m is from https://www.phuket101.net/promThep-cape/. ${REST}` } },
};

const [folder, by, only] = process.argv.slice(2);
if (!folder || !by) throw new Error("Give the place's folder and your GitHub username.");
const out = mkdtempSync(join(tmpdir(), "phuket-"));
try {
  for (const [name, { draw, facing, o }] of Object.entries(ALL)) {
    if (only && only !== name) continue;
    const file = join(out, `${name}.glb`);
    writeFileSync(file, glb({ sets: draw().sets }));
    // The front is drawn toward the south.
    await addLandmark(folder, file, { ...o, by, turn: facing - 180, credit: "OpenStreetMap contributors", license: "ODbL-1.0" }, console.log);
  }
} finally { rmSync(out, { recursive: true }); }
