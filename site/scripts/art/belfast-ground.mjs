// How high Belfast's map stands above the sea at a spot, for the scripts that draw its landmarks in the scan's own heights.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";

const saving = process.argv[2]?.startsWith("--"), folder = (!saving && process.argv[2]) || "places/gb/belfast";
const { center } = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), { hills } = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")), ground = groundFrom(hills), p = project(center);
/** The map's ground at [lat, lon], in meters above the sea. With --save, `saved` takes its place, so a picture of the model alone can stand on any height. */
export const groundAt = ([lat, lon], saved) => (saving && saved !== undefined ? saved : ground(p.to({ lat, lon })) + (hills.low ?? 0));
