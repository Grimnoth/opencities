import { franceGround, lambert93, LIDAR } from "../france.mjs";
import { METERS } from "../geo.mjs";
import { getBytes } from "../net.mjs";

// The moat drops by more than ten metres within one ordinary ground cell.
// Read one metre per pixel in the survey's own grid so the banks stay sharp.
async function aroundCastle([lat, lon], half) {
  const [east, north] = lambert93(lat, lon).map(Math.round);
  const r = Math.ceil(half * 1.08), width = 2 * r, kx = METERS * Math.cos(lat * Math.PI / 180);
  const data = await getBytes(`https://data.geopf.fr/wms-r?${new URLSearchParams({
    SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap",
    LAYERS: "IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93",
    STYLES: "", CRS: "EPSG:2154", BBOX: [east - r, north - r, east + r, north + r].join(","),
    WIDTH: width, HEIGHT: width, FORMAT: "image/x-bil;bits=32",
  })}`);
  if (data.length !== width * width * 4) throw Error("Unexpected IGN ground grid for Angers");
  return (x, y) => {
    const [e, n] = lambert93(lat + y / METERS, lon + x / kx);
    const i = Math.floor(e - east + r), j = Math.floor(north + r - n);
    if (i < 0 || j < 0 || i >= width || j >= width) return;
    const h = data.readFloatLE(4 * (j * width + i));
    if (h > 0 && h < 100) return h;
  };
}

export default {
  box: [47.41, -0.65, 47.54, -0.46],
  ground: franceGround, groundSource: LIDAR, whole: true, calm: true, step: 16, rails: true,
  // The mapped cycle path is on the outside of each span. Centre the shared
  // deck between the tram tracks, with heights from the IGN surface grid.
  footbridges: {
    243232984: Object.assign([
      [47.4808205, -0.5539430, 21.9],
      [47.4807379, -0.5536486, 22.8],
      [47.4806552, -0.5533543, 23.8],
      [47.4805726, -0.5530599, 24.8],
      [47.4804900, -0.5527655, 25.8],
      [47.4804074, -0.5524711, 26.7],
      [47.4803247, -0.5521768, 27.2],
      [47.4802421, -0.5518824, 27.5],
      [47.4801595, -0.5515880, 27.5],
      [47.4800768, -0.5512937, 27.2],
      [47.4799942, -0.5509993, 26.6],
      [47.4799116, -0.5507049, 25.8],
      [47.4798083, -0.5503370, 24.7],
    ], { width: 20 }),
    692845108: Object.assign([
      [47.4743497, -0.5582253, 21.3],
      [47.4742642, -0.5579337, 22.0],
      [47.4741787, -0.5576420, 22.6],
      [47.4740933, -0.5573503, 22.8],
      [47.4740078, -0.5570587, 22.8],
      [47.4739223, -0.5567670, 22.6],
      [47.4738760, -0.5566090, 22.4],
    ], { width: 15 }),
  },
  finer: { spots: [[47.4701, -0.56, 188], [47.47135, -0.55637, 115]], read: aroundCastle },
};
