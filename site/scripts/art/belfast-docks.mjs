// Cuts Belfast's dry docks open, at the depth that the laser scans measured: the shipyard's Building Dock between Samson and Goliath, and the docks where the Titanic and the Nomadic were fitted out.
//   node site/scripts/art/belfast-docks.mjs places/gb/belfast
// The map's ground runs on level over them, because `DOCKS` in builder/belfast.mjs fills them in. Run it again after `npm run new`.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DOCKS } from "../../../packages/opencities/src/builder/belfast.mjs";

const file = join(process.argv[2], "place.json"), text = readFileSync(file, "utf8"), place = JSON.parse(text);
place.pits = DOCKS.map(({ name, ring, floor }) => ({ name, edge: ring, floor: [ring.map((p) => [...p, floor])] }));
const short = JSON.stringify(place.pits).replaceAll('{"name"', '\n    {"name"').replace(/\]$/, "\n  ]");
delete place.pits;
writeFileSync(file, `${JSON.stringify(place, null, 2).replace(/\n\}$/, "")},\n  "pits": ${short}\n}\n`);
console.log(`${DOCKS.length} docks`);
