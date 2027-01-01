// Draws Hiroshima's landmarks: the Atomic Bomb Dome, the main keep of Hiroshima Castle, the Peace Memorial Museum, Seifukan in Shukkeien, the World Peace Memorial Cathedral and Fudoin's main hall.
//   node site/scripts/art/hiroshima.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as castle, it does only that one. DRAW_ONLY=1 saves the files and leaves the map alone.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { castle, cathedral, dome, fudoin, museum, museumEast, seifukan } from "./hiroshima-landmarks.mjs";
import { glb } from "./tools.mjs";

const PLACE = "places/jp/hiroshima", PLATEAU = "https://www.mlit.go.jp/plateau/";
/** The top of the castle's stone base above the map's ground. It is 15.2 m above the sea, and the map's ground there is higher than the moat where the base starts. */
function baseAt([lat, lon]) {
  if (!existsSync(join(PLACE, "scene.json"))) return 7.65;
  const read = (f) => JSON.parse(readFileSync(join(PLACE, f), "utf8")), { center } = read("place.json"), { hills } = read("scene.json");
  return 15.21 - (groundFrom(hills)([(lon - center[1]) * 222640 * Math.cos((center[0] * Math.PI) / 180), (lat - center[0]) * 222640]) + (hills.low ?? 0));
}
const KEEP = [34.402747, 132.459054];
const MODELS = {
  dome: { id: "atomic-bomb-dome", name: "Atomic Bomb Dome", building: "r1506282", at: [34.395471, 132.45358], hollow: true, draw: dome, source: "https://www.openstreetmap.org/relation/1506282", credit: "OpenStreetMap contributors", notes: "The ruin as it stands: walls without floors or roofs, and the bare steel frame of the dome. The place and height of each wall and the 25 m top are OpenStreetMap's. Windows, worn edges, bare brick and steel are estimated from an open photo (Wikimedia Commons, Atomic Bomb Dome in a rainy day.JPG). Rubble and the props inside are left out." },
  castle: { id: "hiroshima-castle", name: "Hiroshima Castle", building: "w105823448", at: KEEP, draw: () => castle(baseAt(KEEP)), notes: "Today's keep, 26.6 m tall on a stone base of 12.4 m, as the city says. The base starts at the moat, below the map's ground, so less of it shows. Eaves, gables, boards and windows follow the city's published studies of the keep. The exact sizes of gables and windows and the entrance are estimated from open photos (Wikimedia Commons, Tenshu of Hiroshima Castle 1 and 6)." },
  museum: { id: "hiroshima-peace-memorial-museum", name: "Hiroshima Peace Memorial Museum", building: "w60867023", at: [34.391812, 132.452102], open: true, replaces: ["w686287418", "w686287420"], draw: museum, notes: "A plain shape. The outline is OpenStreetMap's and the height is PLATEAU's, 13.1 m. The corridors to its neighbors are 10.1 m high in PLATEAU. The columns, the 6.2 m of open space below, the core and the windows are estimated." },
  east: { id: "hiroshima-peace-memorial-museum-east", name: "Hiroshima Peace Memorial Museum East Building", building: "w60867022", at: [34.391548, 132.453097], draw: museumEast, notes: "A plain shape. The outline is OpenStreetMap's and the height is fitted to PLATEAU's. The windows and columns are estimated." },
  seifukan: { id: "seifukan", name: "Seifukan", building: "w105820830", at: [34.400098, 132.46732], replaces: ["w105820789"], draw: seifukan, notes: "The outline and the height of 4.9 m are PLATEAU's. The hipped roofs of wood shingles follow written descriptions. Their split into three, the gable, the walls and the doors are estimated from an open photo (Wikimedia Commons, Seifukan Teahouse in Shukkei Garden 1)." },
  cathedral: { id: "world-peace-memorial-cathedral", name: "World Peace Memorial Cathedral", building: "w125451009", at: [34.39563, 132.467783], replaces: ["w125451063"], draw: cathedral, notes: "A plain shape. The outline and the top of the roof, about 27 m, are PLATEAU's, and the bell tower is 45 m tall, as Hiroshima Prefecture says. The tower's exact spot, the heights of the lower roofs and the windows are estimated. The crosses, the bust and the carved panels are left out." },
  fudoin: { id: "fudoin", name: "Fudoin Main Hall", building: "w190155686", at: [34.427014, 132.471121], draw: fudoin, notes: "The outline and the height of 13.8 m are PLATEAU's. The two shingled roofs and the open front porch follow written descriptions. The other sizes, brackets and doors are estimated from open photos (Wikimedia Commons, Fudoin kondo 1 and 3)." },
};

const [out, only] = process.argv.slice(2);
if (!out) { console.log("Say where the .glb files go."); process.exit(1); }
mkdirSync(out, { recursive: true });
for (const [name, { draw, notes, ...o }] of Object.entries(MODELS)) {
  if (only && name !== only) continue;
  const s = draw(), file = join(out, `${o.id}.glb`);
  let count = 0, tall = 0; for (const p of s.sets.values()) { count += p.length / 9; for (let i = 1; i < p.length; i += 3) tall = Math.max(tall, p[i]); }
  writeFileSync(file, glb(s));
  console.log(`${name}: ${count} triangles, ${tall.toFixed(1)} m`);
  if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { source: PLATEAU, ...o, by: "gdilla", license: "ODbL-1.0", notes: `Drawn in code. ${notes}` }, console.log);
}
