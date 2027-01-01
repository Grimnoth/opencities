import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";
import { project } from "../geo.mjs";

// The monument in Plaza Muñoz Gamero is classified as a house in the supplemental footprints.
// Keep the mapped tourist kiosk and reject only detections at the monument.
const plaza = project([-53.162669, -70.908026]);
function houses(pieces, taken) {
  return unmapped(pieces, taken).filter(({ ring }) => {
    const [lon, lat] = ring[0];
    return Math.hypot(...plaza.exact({ lat, lon })) > 24; // 12 m in scene units
  });
}

// Most residential blocks outside the historic center have streets but no mapped houses.
export default {
  box: [-53.20, -70.99, -53.11, -70.84],
  outlines: overturePieces,
  houses,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
