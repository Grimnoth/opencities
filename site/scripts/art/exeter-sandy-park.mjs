// Sandy Park, the home of the Exeter Chiefs, as one plain block for each stand, in the files of the stands in `buildings/`.
// The stands are recent, and the law's exception for buildings doesn't clearly cover 3D models. So seats, roofs, masts, signs and colors of the club are left out. The field is the map's own.
// Outlines are OpenStreetMap's, and heights are from the Environment Agency's laser scan (LIDAR Composite 2022, first return, 1 m). The east stand was rebuilt after that scan, so its height is estimated.
// Run with: node site/scripts/art/exeter-sandy-park.mjs places/gb/exeter
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SCAN = "https://environment.data.gov.uk/survey", LOOK = { windows: "none", wall: "#a9adac", roofColor: "#c4c8c8" };
/** The four stands, by map id. The main stand on the west side carries the ground's name, because the tour opens it. */
const STANDS = [
  { id: "w656477599", name: "Sandy Park", side: "west", top: 14.6, outline: [[50.710071, -3.468283], [50.7099233, -3.4683547], [50.7099398, -3.4684611], [50.709887, -3.4684881], [50.7098924, -3.4685307], [50.7095232, -3.4686941], [50.7094164, -3.4687482], [50.7092381, -3.4688289], [50.7092293, -3.4687956], [50.7091759, -3.4688176], [50.7091549, -3.4687072], [50.7089908, -3.4687791], [50.7089189, -3.4684007], [50.7100015, -3.4679038]] },
  { id: "w656477600", name: "Sandy Park, north stand", side: "north", top: 8.7, outline: [[50.7101438, -3.4675935], [50.7101014, -3.4677222], [50.710064, -3.467741], [50.7098845, -3.4667553], [50.7099881, -3.4667123]] },
  { id: "w656477601", name: "Sandy Park, east stand", side: "east", top: 11, outline: [[50.7097468, -3.4667218], [50.7086942, -3.4671848], [50.7086685, -3.4670391], [50.7097211, -3.4665761]] },
  { id: "w656477602", name: "Sandy Park, south stand", side: "south", top: 7, outline: [[50.7088096, -3.4683558], [50.7086863, -3.4684129], [50.7084713, -3.4672541], [50.7085946, -3.4671971]] },
];

const folder = join(process.argv[2], "buildings");
mkdirSync(folder, { recursive: true });
for (const { id, name, side, top, outline } of STANDS) {
  const height = side === "east" ? "It was rebuilt in 2022, after the Environment Agency's laser scan, so its height is estimated." : "Its height is from the Environment Agency's 1 m laser scan.";
  const notes = `The ${side} stand, kept to one plain block because its design is recent and may be protected. The outline is from OpenStreetMap. ${height} Colors are estimated. Made by site/scripts/art/exeter-sandy-park.mjs.`;
  writeFileSync(join(folder, `${id}.json`), `${JSON.stringify({ id, name, by: "jasoncartwright", shapeSources: [SCAN, `https://www.openstreetmap.org/way/${id.slice(1)}`], notes, sections: [{ outline, top, ...LOOK }] }, null, 1)}\n`);
  console.log(id, name, top, "m");
}
