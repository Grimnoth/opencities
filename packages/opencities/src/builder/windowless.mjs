// Structures without windows: the piers and anchorages of bridges, tanks, silos, chimneys and the like. A map draws them as buildings, so without this they get rows of office windows that light up at night.
// `npm run new` writes their map ids to windowless.json, and the site takes their windows off when it makes a place's files.
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** What the map calls something that never has windows. */
const BLANK = /^(storage_tank|tank|silo|gasometer|digester|chimney|stack|water_tower|reservoir_covered|covered_reservoir|cooling|cooling_tower|ventilation_shaft|air_shaft|air_vent|bunker|transformer_tower|obelisk|column|storage_dome)$/;
/** An old gasometer or bunker that is a home or an office today does have windows. */
const LIVED_IN = /^(apartments|residential|house|dormitory|office|commercial|retail|hotel|civic|public|museum|school|university|college|train_station)$/;

/** Whether what the map says about a building means that it has no windows. */
export function isWindowless(t = {}) {
  if (t["bridge:support"] && t["bridge:support"] !== "no") return true;
  return (BLANK.test(t.building ?? "") || BLANK.test(t.man_made ?? "")) && !LIVED_IN.test(t.building ?? "") && !["amenity", "shop", "office", "leisure", "building:use"].some((k) => t[k]) && !/hotel|hostel|museum|gallery|apartment/.test(t.tourism ?? "");
}

/** A plain wall, in `LOOKS` in engine/parts.ts. */
const PLAIN = 3;
/** The same map with plain walls on the buildings in `ids`. Every building keeps its number, so no other one changes its look. A recorded glass or concrete front stays. */
export function withoutWindows(scene, ids) {
  const blank = new Set(ids), gone = [...(scene.gone ?? [])], old = new Set(gone), buildings = [], parts = (scene.parts ?? []).map((p) => (p[5] === 0 && blank.has(p[9]) ? p.with(5, PLAIN) : p));
  let at = -1;
  for (const b of scene.buildings) {
    do at++; while (old.has(at));
    if (!blank.has(b[0])) { buildings.push(b); continue; }
    const [id, height, ...ring] = b;
    gone.push(at);
    // Its number is far above those that the map gives to buildings with sections.
    parts.push([height, 0, 0, 0, 0, PLAIN, "", "", 100_000 + at, id, ...ring]);
  }
  return { ...scene, ...(gone.length && { gone: gone.sort((a, b) => a - b) }), buildings, parts };
}

/** Writes windowless.json, or takes it away when the map has none. */
export function saveWindowless(folder, ids) {
  const file = join(folder, "windowless.json");
  if (ids.length) writeFileSync(file, `${JSON.stringify([...ids].sort())}\n`); else rmSync(file, { force: true });
}
