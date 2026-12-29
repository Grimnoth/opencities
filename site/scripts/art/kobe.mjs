// Draws Kobe's landmarks: the Port Tower, the Weathercock House, Ikuta Shrine, the rest house of the Nunobiki Herb Gardens and the Prefectural Museum of Art.
// Sizes come from Hyogo Prefecture's laser scan (CC BY 4.0), and looks from these photos on Wikimedia Commons: "KOBE PORT TOWER on 9th November 2024" and "Kobe Port Tower on 9th November 2024", "Kobe City Thomas House", "Thomas house(2020-12-27)" and "View of Thomas House from Kitano Temman Shrine in Kitano-cho, Kobe", "Ikuta-jinja-Haiden", "Nunobiki herb garden02s3200" and "Hyogo Prefectural Museum of Art oct 2018".
//   node site/scripts/art/kobe.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as tower, it does only that one. DRAW_ONLY=1 saves the files and leaves the map alone.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { portTower } from "./kobe-port-tower.mjs";
import { ikuta, romon } from "./kobe-ikuta.mjs";
import { museum, restHouse } from "./kobe-landmarks.mjs";
import { weathercock } from "./kobe-weathercock.mjs";
import { glb } from "./tools.mjs";

const PLACE = "places/jp/kobe", SCAN = "https://www.geospatial.jp/ckan/dataset/2010-2018-hyogo-geo-dsm";
const MODELS = {
  tower: { id: "kobe-port-tower", name: "Kobe Port Tower", building: "w99457921", at: [34.682635, 135.186716], draw: portTower, notes: "The curve follows from 32 straight pipes, fitted to six rings and the top deck in Hyogo Prefecture's laser scan and to open photos. The scan puts the roof at 94 m and the room on it at 99 m, and the builder gives 108 m, so the thin rod between the two is a guess. The deck on the roof is shown as it has been since 2024, without its letters." },
  weathercock: { id: "weathercock-house", name: "Weathercock House", building: "w302852228", at: [34.701381, 135.189503], draw: weathercock, notes: "The outline is OpenStreetMap's, and the heights of the roofs are from Hyogo Prefecture's laser scan. The tip of the tower's roof and the weathercock are estimated from open photos. So are the walls to the south and east. The windows of the other two sides are guesses." },
  shrine: { id: "ikuta-shrine", name: "Ikuta Shrine", building: "w319062062", at: [34.694795, 135.190697], replaces: ["w808683041", "w808683039", "r19506815"], open: true, draw: ikuta, notes: "The size and height of every roof are from Hyogo Prefecture's laser scan. The front is drawn from an open photo. The doors, posts and beams of the main hall and the wings at the back are estimated." },
  gate: { id: "ikuta-shrine-gate", name: "Gate of Ikuta Shrine", building: "w315897887", at: [34.694486, 135.190794], open: true, draw: romon, notes: "The size and height of the roof are from Hyogo Prefecture's laser scan. The rooms, posts and railing under it are estimated." },
  resthouse: { id: "nunobiki-herb-gardens-rest-house", name: "View Rest House, Nunobiki Herb Gardens", building: "w713003572", at: [34.717389, 135.191238], draw: restHouse, notes: "A plain shape. The roofs are from Hyogo Prefecture's laser scan and the colors from an open photo. The windows are only typical ones." },
  museum: { id: "hyogo-prefectural-museum-of-art", name: "Hyogo Prefectural Museum of Art", building: "w182492589", at: [34.699234, 135.218154], draw: museum, notes: "A plain shape. The halls, roofs and terraces are from Hyogo Prefecture's laser scan, and the roofs end at the 23.1 m that the museum gives. How far the glass reaches is estimated. The artwork on the roof is left out." },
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
  if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { ...o, by: "gdilla", source: SCAN, license: "CC-BY-4.0", notes: `Drawn in code. ${notes}` }, console.log);
}
