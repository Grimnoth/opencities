import { franceBridges, franceGround, lambert93, LIDAR, TOPO } from "../france.mjs";
import { METERS } from "../geo.mjs";
import { getBytes } from "../net.mjs";
import charleville from "./fr-charleville-mezieres.mjs";

/** Bare ground every meter around a spot, read in the survey's own grid, so the walls of the ditches stay steep. */
async function ramparts([lat, lon], half) {
  const [east, north] = lambert93(lat, lon).map(Math.round), r = Math.ceil(half * 1.08), width = 2 * r, kx = METERS * Math.cos((lat * Math.PI) / 180);
  const data = await getBytes(`https://data.geopf.fr/wms-r?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: "IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93", STYLES: "", CRS: "EPSG:2154", BBOX: [east - r, north - r, east + r, north + r].join(","), WIDTH: width, HEIGHT: width, FORMAT: "image/x-bil;bits=32" })}`);
  if (data.length !== width * width * 4) throw new Error("France's ground heights came back in another form.");
  return (x, y) => {
    const [e, n] = lambert93(lat + y / METERS, lon + x / kx), i = Math.floor(e - east + r), j = Math.floor(north + r - n);
    if (i < 0 || j < 0 || i >= width || j >= width) return;
    // The lowest ground within a meter, so its 2 m steps stay behind the stone faces of site/scripts/art/givet-walls.mjs and don't stick out as teeth.
    let h = Infinity;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (i + a >= 0 && i + a < width && j + b >= 0 && j + b < width) h = Math.min(h, data.readFloatLE(4 * ((j + b) * width + i + a)));
    if (h > 80 && h < 300) return h;
  };
}

export default {
  // Givet, on both banks of the Meuse. Charlemont and the Mont d'Haurs rise about 100 m from the river, and a height every 16 m keeps their cliffs steep.
  // The laser scan goes on past the border. The national map doesn't know the roofs here either, so they are measured in the scan as in Charleville-Mézières.
  box: [50.102, 4.77, 50.17, 4.876], ground: franceGround, groundSource: LIDAR, whole: true, calm: true, step: 16, bridges: franceBridges, roofs: charleville.roofs, source: TOPO,
  // The ditches and bastions of Charlemont, from west to east along its ridge, and those of Fort Condé north of it.
  finer: { spots: [[50.135, 4.8037, 300], [50.13545, 4.8085, 190], [50.13545, 4.8124, 170], [50.13545, 4.8165, 190], [50.135, 4.8188, 90], [50.13968, 4.8043, 200]], read: ramparts },
};
