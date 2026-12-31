import { franceBridges, franceGround, lambert93, LIDAR } from "../france.mjs";
import { METERS } from "../geo.mjs";
import { getBytes } from "../net.mjs";

/** Bare ground every meter around a spot, read in the survey's own grid as in Angers, so the walls of the ditches stay steep. */
async function ramparts([lat, lon], half) {
  const [east, north] = lambert93(lat, lon).map(Math.round), r = Math.ceil(half * 1.08), width = 2 * r, kx = METERS * Math.cos((lat * Math.PI) / 180);
  const data = await getBytes(`https://data.geopf.fr/wms-r?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: "IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93", STYLES: "", CRS: "EPSG:2154", BBOX: [east - r, north - r, east + r, north + r].join(","), WIDTH: width, HEIGHT: width, FORMAT: "image/x-bil;bits=32" })}`);
  if (data.length !== width * width * 4) throw new Error("France's ground heights came back in another form.");
  return (x, y) => {
    const [e, n] = lambert93(lat + y / METERS, lon + x / kx), i = Math.floor(e - east + r), j = Math.floor(north + r - n);
    if (i < 0 || j < 0 || i >= width || j >= width) return;
    const h = data.readFloatLE(4 * (j * width + i));
    if (h > 200 && h < 450) return h;
  };
}

export default {
  // Longwy. Vauban's fortress stands on a plateau more than 100 m above the Chiers, and the laser scan has its bare ground. A height every 16 m keeps the edge of the plateau.
  box: [49.49, 5.72, 49.55, 5.815], ground: franceGround, groundSource: LIDAR, whole: true, calm: true, step: 16, bridges: franceBridges,
  // The ditches are 8 to 13 m deep between upright walls, which an ordinary square turns into a ramp.
  finer: { spots: [[49.5238, 5.7648, 400]], read: ramparts,
    // The street runs through the Porte de France under 6 m of earth, which the scan's bare ground closes.
    basins: [{ up: 374.6, corners: [[49.522168, 5.762894], [49.522355, 5.762914], [49.522355, 5.762986], [49.522168, 5.762966]] }] },
};
