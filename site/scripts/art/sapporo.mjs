// Draws Sapporo's landmarks: the TV Tower, the Former Hokkaido Government Office, the Clock Tower, the Beer Museum and Hokkaido Shrine.
//   node site/scripts/art/sapporo.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as tower, it does only that one. DRAW_ONLY=1 saves the files and leaves the map alone.
// After "npm run new", run all of this again.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { RED_BRICK, redBrick } from "./sapporo-red-brick.mjs";
import { CLOCK_TOWER, clockTower } from "./sapporo-clock-tower.mjs";
import { BEER_MUSEUM, beerMuseum } from "./sapporo-beer-museum.mjs";
import { SHRINE, shrine } from "./sapporo-shrine.mjs";
import { tvTower } from "./sapporo-tv-tower.mjs";
import { glb } from "./tools.mjs";

const PLACE = "places/jp/sapporo", PLATEAU = "https://www.mlit.go.jp/plateau/";
const MODELS = {
  tower: { id: "sapporo-tv-tower", name: "Sapporo TV Tower", building: "w199758828", at: [43.061105, 141.356425], open: true, draw: () => tvTower().turn(10), notes: "The tower ends 147.2 m above the street with its mast. Its width at every height is from PLATEAU, the government's open 3D city model. Bars, windows and colors are simplified from the photo \"Sapporo TV tower, at odori park\" by Masgatotkaca on Wikimedia Commons (CC BY 3.0), and the rooms at street level are estimated. The clock is plain, always shows ten past ten, and has no maker's name." },
  office: { id: "former-hokkaido-government-office", name: "Former Hokkaido Government Office", building: "w36331476", at: RED_BRICK, draw: redBrick, notes: "Roofs, chimneys and the tower are from PLATEAU, the government's open 3D city model. The windows, bands and doors are estimated and evenly spaced. The dome has the red-brown color of its new copper. The tower ends at 33 m, and its flagpole goes about 8.5 m higher." },
  clock: { id: "sapporo-clock-tower", name: "Sapporo Clock Tower", building: "w64747104", at: CLOCK_TOWER, draw: clockTower, notes: "Walls, roofs and the tower are from PLATEAU, the government's open 3D city model, which measured 20.5 m to the top. Windows, boards, the porch, the front gable and the dials are estimated, and were compared with the open photos named in SOURCES.md. The board on the front is blank. The clocks always show ten past ten." },
  beer: { id: "sapporo-beer-museum", name: "Sapporo Beer Museum", building: "w219728956", at: BEER_MUSEUM, draw: beerMuseum, notes: "The heights of its parts are from PLATEAU, the government's open 3D city model, and the shape of the roofs follows the open aerial photo of GSI Japan. The chimney's height, about 48 m, is worked out from its shadow in that photo. The windows and colors are estimated, and were compared with the open photos named in SOURCES.md. Stars and lettering are left out." },
  shrine: { id: "hokkaido-shrine", name: "Hokkaido Shrine", building: "w263954220", at: SHRINE, hollow: true, open: true, replaces: ["w263954216", "w263954217", "w263954218", "w263954219", "w263954225", "w263954226", "w263954227", "w352426222", "w352426223", "w352427100", "w1299530516"], draw: () => shrine().turn(145), notes: "Outlines are the map's, and the ridges follow the open aerial photo of GSI Japan. All heights, walls and colors, and the rooms behind the trees, are estimated, because trees hide the halls in the open data." },
};

const [out, only] = process.argv.slice(2);
if (!out) { console.log("Say where the .glb files go."); process.exit(1); }
mkdirSync(out, { recursive: true });
for (const [name, { draw, notes, ...o }] of Object.entries(MODELS)) {
  if (only && name !== only) continue;
  const k = await draw(), s = k.s ?? k, file = join(out, `${o.id}.glb`);
  let count = 0, tall = 0; for (const p of s.sets.values()) { count += p.length / 9; for (let i = 1; i < p.length; i += 3) tall = Math.max(tall, p[i]); }
  writeFileSync(file, k.save ? k.save() : glb(s));
  console.log(`${name}: ${count} triangles, ${tall.toFixed(1)} m`);
  if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { ...o, by: "gdilla", source: PLATEAU, license: "ODbL-1.0", notes: `Drawn in code. ${notes}` }, console.log);
}
