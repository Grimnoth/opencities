// Highway 1 through the Presidio in San Francisco: the General Douglas MacArthur Tunnel with a front at each end, and both cuttings that lead to it.
// Run with: node site/scripts/art/san-francisco-highway-1.mjs. It can run again at any time, and has to after `npm run roads`, which leaves tunnels out.
// It changes `hills`, `roads`, `decks`, `oneWay`, `drives` and `models` in scene.json, `tunnels` in place.json, the two fronts in models/ and their names in facts.json.
// Heights are the USGS 3D Elevation Program's bare ground of 2023, every meter.
import { evened, meetGround, meters, narrow, putCars, putGround, putModel, putRoads, roadHeight, save, shape, survey, tube } from "./san-francisco-tunnels.mjs";

const ground = await survey("CA_SanFrancisco_B23", [418, 419].map((n) => [`USGS_1M_10_x54y${n}_CA_SanFrancisco_B23.tif`, n]), [37.7885, -122.4725], [37.8, -122.467]);
/** The pavement ends at the portals: the survey has the road up to these spots, and the hill right behind them. */
const bore = tube([37.79257, -122.469615], [37.79615, -122.469546]), { a, b, way, long } = bore;
await putGround([[37.7912, -122.46989, 75], [37.792, -122.46966, 75], [37.79257, -122.46961, 60], [37.79615, -122.46954, 60], [37.7968, -122.46953, 60]], evened(ground, [bore], 8.3));

/** At a portal the survey already climbs a little, so the floor there follows the road outside. Lower than that road, it would show a gap under the asphalt. */
const floorOf = (p, way) => { const [near, far] = [4, 12].map((m) => roadHeight(ground, [p[0] + way[0] * m, p[1] + way[1] * m])); return near + (near - far) / 2; };
const from = floorOf(a, way.map((v) => -v)), to = floorOf(b, way);
// Two lanes each way, as wide as on the bridges at either end.
putRoads(bore, 8.5, from, to);
narrow(bore, 8.5);
meetGround(putCars(bore));

/** Plain concrete, up to the ground above. Numbers are meters across, up and into the hill. */
const TALL = 11, boxes = [[-13, -8.3, -1, TALL, 0, 10.5], [8.3, 13, -1, TALL, 0, 10.5], [-8.3, 8.3, 6.7, TALL, 0, 10.5], [-13.3, 13.3, TALL, TALL + 0.5, -0.3, 10.5]];
const notes = "Where the front stands, how wide the cutting is and how high the ground above it is come from the USGS bare ground of 2023, 1 m apart. The size of the opening, the plain walls and their color are estimated.", NAME = "General Douglas MacArthur Tunnel";
for (const [id, name, building, spot, turn] of [["macarthur-tunnel-south", "south front", "w59766608", bore.south, 1], ["macarthur-tunnel-north", "north front", "w23874453", bore.north, -1]]) {
  const front = shape(bore);
  for (const [w, e, low, high, out, back] of boxes) {
    const p = (x, up, on) => [x * turn, up, on * turn], color = high > TALL ? "#b3ada1" : "#c2bcb0";
    front.quad(color, [p(w, low, out), p(e, low, out), p(e, high, out), p(w, high, out)]);
    front.quad(color, [p(e, low, back), p(w, low, back), p(w, high, back), p(e, high, back)]);
    front.quad(color, [p(w, low, back), p(w, low, out), p(w, high, out), p(w, high, back)]);
    front.quad(color, [p(e, low, out), p(e, low, back), p(e, high, back), p(e, high, out)]);
    front.quad(color, [p(w, high, out), p(e, high, out), p(e, high, back), p(w, high, back)]);
    front.quad(color, [p(w, low, back), p(e, low, back), p(e, low, out), p(w, low, out)]);
  }
  putModel(id, `${NAME}, ${name}`, building, spot, front, notes, NAME);
}
save([{ from: [...bore.south, meters(from)], to: [...bore.north, meters(to)], levels: [0], width: 17, approach: 5 }]);
console.log(`The tunnel is ${Math.round(long)} m long and rises from ${from.toFixed(1)} to ${to.toFixed(1)} m.`);
