// St. Peter's, the Catholic church of Herborn: a tall hall of rubble stone with a round end toward the street, low wings and a slim bell tower.
// Its outline and heights are from Hesse's survey office (LoD2), and its colors from a photo on the parish's website, which SOURCES.md names.
// The church is from 1959 and its design may still be protected, so this is a simple shape: plain walls and roofs, without windows, bell openings or art.
// Run with: node site/scripts/art/herborn-petrus.mjs herborn-petrus.glb
import { readFileSync, writeFileSync } from "node:fs";
import { survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const { parts } = JSON.parse(readFileSync(new URL("herborn.json", import.meta.url), "utf8")).petrus, t = survey(Number(process.argv[3]));
const STONE = "stone #9a8d76";
const [HALL, EAST, PORCH, LINK, ROUND, WEST, ROOM, SOUTH, TOWER] = parts, top = (p) => p.roofs[0][0][2];
const ROOF = new Map([[HALL, "metal #b4b7ad"], [EAST, "paint #dcdad3"], [PORCH, "metal #8f9391"], [LINK, "metal #8f9391"], [ROUND, "slate #65686a"], [WEST, "metal #87909a"], [ROOM, "metal #a5a79f"], [SOUTH, "paint #dcdad3"], [TOWER, "stone #b9b4a2"]]);
for (const p of parts) {
  t.walls(p, [[-99, STONE]], [], 6, null);
  t.roofs(p, ROOF.get(p));
}
writeFileSync(process.argv[2] ?? "herborn-petrus.glb", glb(t.s));
