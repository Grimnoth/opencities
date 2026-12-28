// Draws Osaka's landmarks: Osaka Castle's main tower and its stone walls, Shitenno-ji, Tsutenkaku and the Central Public Hall.
//   node site/scripts/art/osaka.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as castle, it does only that one. DRAW_ONLY=1 saves the files and leaves the map alone.
// After "npm run new", run osaka-ground.mjs first and then all of this again.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { castle } from "./osaka-castle.mjs";
import { levels, PLACE } from "./osaka-ground.mjs";
import { publicHall, shitennoji, tsutenkaku } from "./osaka-landmarks.mjs";
import { AT, KX, KY, SPOT, TURRETS, walls } from "./osaka-walls.mjs";
import { glb } from "./tools.mjs";

const PLATEAU = "https://www.mlit.go.jp/plateau/";
const MODELS = {
  castle: { id: "osaka-castle", name: "Osaka Castle", building: "w34619038", at: [34.687372, 135.52585], draw: () => castle().turn(-5.36), notes: "The size of every floor, roof and gable is from PLATEAU, the government's open 3D city model. Heights are fitted to the 13.3 m stone base and 52.7 m in all that Osaka Prefecture gives. The golden fish on the roof stand above that. Windows, tigers and other ornaments are simplified from open photos." },
  walls: { id: "osaka-castle-walls", name: "Walls of Osaka Castle", building: "w512310561", at: [AT[0] + SPOT[1] / KY, AT[1] + SPOT[0] / KX], hollow: true, open: true, replaces: [...TURRETS.map(([id]) => id), "w487961602"], draw: async () => { const scene = JSON.parse(readFileSync(join(PLACE, "scene.json"), "utf8")), { center } = JSON.parse(readFileSync(join(PLACE, "place.json"), "utf8")), ground = await levels(scene, center); return walls(ground, ground.level(SPOT)); }, notes: "Every stone face, turret and gate is from PLATEAU, the government's open 3D city model. The outer banks of the moats follow the map's water and PLATEAU's bare ground. Stones and colors are simplified." },
  shitennoji: { id: "shitenno-ji", name: "Shitenno-ji", building: "w258846917", at: [34.65395, 135.51655], hollow: true, open: true, replaces: ["w258846859", "w664573978", "w1525716504", "w1525716505", "w1525716506", "w1525716507", "w1525716508", "w1525716509", "w490792812"], draw: shitennoji, notes: "Outlines of all halls are from PLATEAU, the government's open 3D city model. The pagoda is 38 m tall with its 12 m spire, as its builder says. The heights of the other roofs and all details are estimated from open photos." },
  tsutenkaku: { id: "tsutenkaku", name: "Tsutenkaku", building: "w254319878", at: [34.65254, 135.50631], draw: () => tsutenkaku().turn(-15.5), notes: "The tower ends 108 m above the street with its lightning rod. The other sizes are measured in open photos against that. The building between its feet is a guess from one night photo. The advertising signs are left out." },
  hall: { id: "osaka-central-public-hall", name: "Osaka City Central Public Hall", building: "w162382613", at: [34.693542, 135.504006], draw: publicHall, notes: "The outline and the heights of the roofs are from PLATEAU, the government's open 3D city model. The east front is measured in open photos. The other three sides repeat its windows, and their details are estimated." },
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
  if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { ...o, by: "trxphxle", source: PLATEAU, license: "ODbL-1.0", notes: `Drawn in code. ${notes}` }, console.log);
}
