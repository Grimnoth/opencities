// A city's real border, where roaming changes to the next city. `npm run new` runs this, and `npm run border` reads it again.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { borderOf } from "./places.mjs";

/** Keeps a city's real border beside its map. Parks have none, because nobody lives on their other side. */
export async function addBorder(folder, say) {
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8"));
  if (place.kind !== "city") return;
  if (!place.osm) throw new Error(`${folder}/place.json needs "osm", such as "relation/170683"`);
  const border = await borderOf(place.osm, place);
  if (!border) return say(`OpenStreetMap has no border for ${place.name}, so roaming changes cities halfway into the overlap.`);
  writeFileSync(join(folder, "border.json"), JSON.stringify(border) + "\n");
  say(`${place.name}: a border of ${border.rings.reduce((n, r) => n + r.length, 0)} points.`);
}
