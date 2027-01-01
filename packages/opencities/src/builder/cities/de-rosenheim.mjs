import { bavariaGround, bavariaTrees, fitted, LDBV, ROSENHEIM } from "../bavaria.mjs";
import { munichRoofs } from "../munich.mjs";

// Rosenheim, where the Mangfall meets the Inn, from the same files of the state survey as Geisenfeld. The photo in `ground.mjs` uses the same box.
// Munich's way of reading roofs draws each church from its roof planes. Geisenfeld's leaves one with more than 14 of them as a plain block as tall as its tower, which hit about 15 churches here.
// Around Max-Josefs-Platz and the Lokschuppen, other buildings with parts of different heights are drawn that way too.
const SIGHTS = [[47.856, 12.1273], [47.8527, 12.1288]];

/** Moves the corners of each section that lie a little outside its building onto the building's outline. Survey and map differ by up to a few meters, and the scene leaves out a roof with too many corners outside, so a church whose nave has many corners stayed a block. */
export function fitSections(sections, buildings) {
  const lines = new Map(buildings.filter((b) => b.type === "way" && b.geometry?.length > 3).map((b) => [b.id, b.geometry.map((q) => [q.lon, q.lat])]));
  return sections.map((s) => { const line = lines.get(Math.floor(s.id / 1000)); return line ? { ...s, geometry: fitted(s.geometry.map((q) => [q.lon, q.lat]), line).map(([lon, lat]) => ({ lat, lon })) } : s; });
}

export default {
  box: ROSENHEIM, ground: bavariaGround, whole: true,
  roofs: async (buildings, box, more) => { const got = await munichRoofs(buildings, box, { ...more, focus: SIGHTS, near: 250 }); return { ...got, sections: fitSections(got.sections, buildings) }; },
  source: { ...LDBV, name: `${LDBV.name}, 3D building models LoD2, edited by OpenCities`, url: `${LDBV.url}lod2`, used: "Heights of buildings, and the shapes of roofs, with their colors from the aerial photo" },
  groundSource: { ...LDBV, name: `${LDBV.name}, terrain model DGM1, edited by OpenCities`, url: `${LDBV.url}dgm1`, used: "Ground heights" },
  trees: { whole: true, read: (box) => bavariaTrees(box), source: { ...LDBV, name: `${LDBV.name}, surface model DOM20, edited by OpenCities`, url: `${LDBV.url}dom20`, used: "Positions and heights of trees" } },
};
