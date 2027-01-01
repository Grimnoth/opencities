// Draws the landmarks around Osaka Station: the station, its North and South Gate Buildings, Umeda Sky Building, Grand Front Osaka and One Dojima.
//   node site/scripts/art/osaka-umeda.mjs FOLDER [name]
// Saves a .glb file and a lighter NAME-far.glb for each in FOLDER and puts it on the map. With a name, such as one-dojima, it does only that one. DRAW_ONLY=1 saves the files and leaves the map alone.
// After "npm run new", run this again.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { PLACE } from "./osaka-ground.mjs";
import { far } from "./osaka-umeda-far.mjs";
import { PLACES, placed, REAL } from "./osaka-umeda-fit.mjs";
import { glb } from "./tools.mjs";

const PHOTOS = "Fronts and colors follow openly licensed photos, which were only looked at. Lit rooms and shop windows are a made-up pattern.";
const MODELS = {
  "osaka-station": { name: "Osaka Station", open: true, notes: "Only the big roof over the platforms, its trusses and the bridges under it. Osaka City gives about 180 by 100 m for the roof. Its place is read off the open aerial photo on this map, and the heights of its edges are estimated from photos." },
  "osaka-station-street": { name: "Osaka Station", partly: true, carries: true, notes: "The street floor under the tracks: the Central and Midosuji Concourses, the passages between them and the ticket gates. Colors, columns, ceilings and floors follow photos of both halls. Where the walls and columns stand is estimated, and signs, maps and shops are left plain." },
  "north-gate-building": { name: "North Gate Building", notes: "The heights of the wings are estimated from photos." },
  "south-gate-building": { name: "South Gate Building", notes: "No good photo shows the north side, over the tracks, so it repeats the south side." },
  "umeda-sky-building": { name: "Umeda Sky Building", open: true, notes: "The north and west sides repeat the south and east ones." },
  "grand-front-osaka-north": { name: "Grand Front Osaka North Building", replaces: ["w469076709", "w469076710"], notes: "Towers B and C with the shops below. The north end of the shops is a guess." },
  "grand-front-osaka-south": { name: "Grand Front Osaka South Building", replaces: ["w469076711"], notes: "Tower A with the round shops below. The middle of the north side is a guess." },
  "grand-front-owners-tower": { name: "Grand Front Osaka Owners Tower", notes: "The north and east sides near the street are a guess, and the low wing is a plain block." },
  "one-dojima": { name: "One Dojima", notes: "The outline and the height of every floor are measured on the building notice that was posted at the site. The roof, the hotel's front door and the lower west side are estimated." },
};

const [out, only] = process.argv.slice(2);
if (!out) { console.log("Say where the .glb files go."); process.exit(1); }
mkdirSync(out, { recursive: true });
for (const [id, { notes, ...o }] of Object.entries(MODELS)) {
  if (only && id !== only) continue;
  const { id: building, at, turn } = REAL[PLACES[id].real], file = join(out, `${id}.glb`), plain = join(out, `${id}-far.glb`);
  writeFileSync(file, glb(placed(id).turn(-turn))); writeFileSync(plain, glb(far(id).turn(-turn)));
  if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { ...o, id, building, at, plain, by: "bennewton999", source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", notes: `Drawn in code on the map's own outline. ${notes} ${PHOTOS}` }, console.log);
}
