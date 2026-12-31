// Takes the laser scan's solid block out of the half-size Eiffel Tower in Las Vegas.
// The scan sees the open iron as one roof 83 m up, so `npm run measure` gives the casino around its legs a tower there. The model already draws it.
// Run it again after `npm run measure`, and then las-vegas-lights.mjs, because the lights follow the walls:
//   node site/scripts/art/las-vegas-tower.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { inside, project } from "../../../packages/opencities/src/builder/geo.mjs";

const PLACE = new URL("../../../places/us/las-vegas/", import.meta.url), read = (f) => JSON.parse(readFileSync(new URL(f, PLACE), "utf8"));
const CASINO = "w33974140", scene = read("scene.json"), place = read("place.json"), { at: [lat, lon] } = read("models/eiffel-tower.json");
const tower = project(place.center).to({ lat, lon }), pairs = (f) => Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2], f[i * 2 + 1]]);
/** A piece of the casino over 40 m that stands around the middle of the tower. The casino itself is 19 m. Heights are in half meters. */
const wrong = (p) => p[9] === CASINO && p[0] > 80 && inside(tower, pairs(p.slice(10)));
const parts = scene.parts.filter((p) => !wrong(p)), gone = scene.parts.length - parts.length;
if (gone) {
  writeFileSync(new URL("scene.json", PLACE), JSON.stringify({ ...scene, parts }));
  const file = new URL("place.json", PLACE);
  writeFileSync(file, readFileSync(file, "utf8").replace(/"sections": \d+/, `"sections": ${parts.length}`));
}
console.log(`${gone} taken out, ${parts.length} sections left.`);
