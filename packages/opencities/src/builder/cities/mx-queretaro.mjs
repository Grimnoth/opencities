import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** Drops a mistyped OSM height on way 621842336 (6 floors tagged height=100) so it renders from its 6 floors, and fills unmapped houses from Overture. */
async function roofs(buildings, box, { say }) {
  for (const b of buildings) {
    if (b.id === 621842336 && b.tags?.height === "100" && b.tags?.["building:levels"] === "6") {
      delete b.tags.height;
    }
  }
  const houses = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3));
  return { added: 0, houses };
}

// Santiago de Querétaro lies in a highland valley framed by the Cerro de las Campanas and La Cruz.
// OpenStreetMap maps about 7,100 buildings here, leaving whole blocks of the historic center and surrounding neighborhoods empty,
// so Overture fills the unmapped footprints and GEDTM30 provides bare-earth ground heights.
export default {
  box: [20.54, -100.44, 20.64, -100.34],
  ground: townGround,
  groundSource: GEDTM,
  roofs,
  source: {
    name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings",
    license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)",
    url: "https://docs.overturemaps.org/attribution/",
    used: "Houses that OpenStreetMap doesn't have",
  },
};
