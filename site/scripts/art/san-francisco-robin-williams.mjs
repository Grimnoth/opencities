// The Robin Williams Tunnel, on the freeway north of the Golden Gate Bridge: two half-round tubes of four lanes each, with the rainbows over their south ends.
// Run with: node site/scripts/art/san-francisco-robin-williams.mjs. It can run again at any time, and has to after `npm run roads`, which leaves tunnels out.
// It changes `hills`, `decks`, `oneWay` and `models` in scene.json, `tunnels` in place.json, the two tubes in models/ and their names in facts.json.
// Heights are the USGS 3D Elevation Program's bare ground of 2018, every meter. The survey of 2023 stops at the Golden Gate.
import { evened, meters, putGround, putModel, putRoads, roadHeight, save, shape, survey, tube } from "./san-francisco-tunnels.mjs";

const { PI, cos, sin, min, abs, ceil, round } = Math;
const ground = await survey("CA_NoCal_Wildfires_B5b_QL1_2018", [["USGS_1m_x54y419_CA_NoCal_Wildfires_B5b_QL1_2018.tif", 419]], [37.8395, -122.4915], [37.8498, -122.4815]);
/** The survey has the road itself up to this many meters from an opening. */
const CLEAR = 8;
/** Each tube, with its way on OpenStreetMap and the height of the wall over the road at each end. */
const TUBES = [
  { id: "robin-williams-tunnel-southbound", building: "w513534048", bore: tube([37.84319, -122.48593], [37.8459, -122.48663]), tall: [14.6, 12.9] },
  { id: "robin-williams-tunnel-northbound", building: "w27092098", bore: tube([37.84325, -122.48556], [37.84596, -122.48626]), tall: [14.2, 13.3] },
];
for (const t of TUBES) {
  const { a, b, way, long } = t.bore, out = (p, m) => roadHeight(ground, [p[0] + way[0] * m, p[1] + way[1] * m]), [low, high] = [out(a, -CLEAR), out(b, CLEAR)];
  t.grade = (high - low) / (long + CLEAR * 2);
  t.from = low + t.grade * CLEAR; t.to = high - t.grade * CLEAR;
}
// The road is 16 m wide on the map. The ground is finer up to about 130 m from each opening.
await putGround(TUBES.flatMap(({ bore: { south, north } }) => [[...south, 60], [south[0] - 0.0006, south[1] + 0.00012, 60], [...north, 60], [north[0] + 0.0006, north[1] - 0.00012, 60]]), evened(ground, TUBES.map((t) => t.bore), 12.3, CLEAR, TUBES.map((t) => t.grade), 0.5));

/** A half circle, because a tunnel's opening can be 7 m high at most. Its middle lies a little under the road. The rainbow stands `SET` back in the wall, and the tube begins at `INNER`. */
const R = 7.1, SINK = 0.15, DEEP = 10.5, PARTS = 24, SET = 0.3, INNER = 0.7;
/** How far the wall reaches to each side in the south and in the north. Between the tubes, the walls meet. */
const HALF = [16.4, 16.4];
/** From the outside in, each band with its width in meters. */
const RAINBOW = [["#e28a58", 0.6], ["#fff3c8", 0.35], ["#b3e2c8", 0.35], ["#9ad4f6", 0.35], ["#dde3f5", 0.35]];
/** The south and the north walls, and the panels that stand out beside the rainbows. */
const BLUE = "#b4d3df", GREEN = "#cbe6d3", WALLS = [BLUE, GREEN], CAP = "#bfd6de", EDGE = "#5f706f", INSIDE = "#5c564d", LAMP = "#ef9a35", FLOOR = "#4c4d50";
const NOTES = "The ends, the grade and the height of the walls come from the USGS bare ground of 2018, 1 m apart. The half-round openings, the four lanes in each tube and the rainbows on the south ends only are described by the Sausalito Historical Society and KQED. The five bands, the walls, the panels and the amber lamps follow a public domain photo of the south end. The size of the opening and all shades are estimated, and so is how the north ends look beyond their green walls.";
const tunnels = TUBES.map(({ id, building, bore, tall, from, to }) => {
  const { long } = bore, body = shape(bore);
  putRoads(bore, 14, from, to);
  const angle = (i) => PI - (PI * i) / PARTS, floor = (on) => ((to - from) * on) / long - SINK, arch = (r, i, on, up) => [r * cos(angle(i)), up + r * sin(angle(i)), on];
  for (const [end, turn] of [[0, 1], [1, -1]]) {
    const WALL = WALLS[end], wide = HALF[end], at = end ? long : 0, up = floor(at), top = up + SINK + tall[end], face = (r, i, back = 0) => { const [x, y] = arch(r, i, 0, up); return [x * turn, y, at + back * turn]; };
    const rings = end ? [[BLUE, 1]] : RAINBOW, rim = R + rings.reduce((s, [, w]) => s + w, 0);
    // Each band reaches out behind the next one, so its faces stay wide. Corners are rounded to 10 cm, and narrow faces would each catch the light in their own way.
    let r = rim;
    for (const [n, [color, w]] of rings.entries()) { r -= w; const back = SET + n * 0.1; for (let i = 0; i < PARTS; i++) body.quad(color, [face(r, i + 1, back), face(r, i, back), face(rim, i, back), face(rim, i + 1, back)]); }
    for (let i = 0; i < PARTS; i++) body.quad(EDGE, [face(rim, i + 1, SET), face(rim, i, SET), face(rim, i), face(rim, i + 1)]);
    // For the same reason the wall takes half as many faces as the bands.
    const step = 2, edge = (i) => { const c = cos(angle(i)), s = sin(angle(i)), k = min(abs(c) > 1e-6 ? wide / abs(c) : Infinity, s > 1e-6 ? (top - up) / s : Infinity); return [c * k * turn, up + s * k, at]; };
    for (let i = 0; i < PARTS; i += step) {
      const [p, q] = [edge(i), edge(i + step)], corner = abs(abs(p[0]) - wide) < 0.01 !== abs(abs(q[0]) - wide) < 0.01 ? [turn * (i < PARTS / 2 ? -wide : wide), top, at] : null;
      body.quad(WALL, [face(rim, i + step), face(rim, i), p, corner ?? q]);
      if (corner) body.quad(WALL, [face(rim, i + step), corner, q, q]);
    }
    // Its base, sides and top reach into the hill.
    const box = (color, w, e, low, high, out, back) => {
      const p = (x, y, on) => [x * turn, y, at + on * turn];
      body.quad(color, [p(w, low, back), p(w, low, out), p(w, high, out), p(w, high, back)]);
      body.quad(color, [p(e, low, out), p(e, low, back), p(e, high, back), p(e, high, out)]);
      body.quad(color, [p(w, high, out), p(e, high, out), p(e, high, back), p(w, high, back)]);
      return p;
    };
    const front = (p, color, w, e, low, high, out) => body.quad(color, [p(w, low, out), p(e, low, out), p(e, high, out), p(w, high, out)]);
    front(box(CAP, -wide - 0.3, wide + 0.3, top, top + 0.5, -0.3, DEEP), CAP, -wide - 0.3, wide + 0.3, top, top + 0.5, -0.3);
    const p = box(WALL, -wide, wide, up - 1, top, 0, DEEP);
    for (const s of [-1, 1]) {
      const [w, e] = s < 0 ? [-wide, -rim] : [rim, wide], panel = s < 0 ? [-wide, -10] : [10, wide];
      front(p, WALL, w, e, up - 1, up, 0);
      if (!end) front(box(GREEN, ...panel, up - 1, top - 1.8, -0.4, 0), GREEN, ...panel, up - 1, top - 1.8, -0.4);
    }
  }
  // The inside, with a row of amber lamps along each wall.
  const parts = ceil(long / 40), on = (k) => INNER + ((long - INNER - SET) * k) / parts;
  for (let k = 0; k < parts; k++) {
    body.quad(FLOOR, [[-R, floor(on(k)), on(k)], [R, floor(on(k)), on(k)], [R, floor(on(k + 1)), on(k + 1)], [-R, floor(on(k + 1)), on(k + 1)]]);
    for (let i = 0; i < PARTS; i++) body.quad(INSIDE, [arch(R, i, on(k), floor(on(k))), arch(R, i, on(k + 1), floor(on(k + 1))), arch(R, i + 1, on(k + 1), floor(on(k + 1))), arch(R, i + 1, on(k), floor(on(k)))]);
  }
  for (const side of [-1, 1]) for (let s = 2; s + 2.4 < long; s += 3.2) {
    const [low, high] = [40, 44].map((d) => [side * (R - 0.12) * cos((d * PI) / 180), (R - 0.12) * sin((d * PI) / 180)]), q = [[...low, s], [...low, s + 2.4], [...high, s + 2.4], [...high, s]].map(([x, y, z]) => [x, floor(z) + y, z]);
    body.quad(LAMP, side < 0 ? q : q.reverse(), "lit");
  }
  putModel(id, `Robin Williams Tunnel, ${id.split("-").at(-1)}`, building, bore.south, body, NOTES, "Robin Williams Tunnel");
  console.log(`${id}: ${round(long)} m long, from ${from.toFixed(1)} to ${to.toFixed(1)} m.`);
  return { from: [...bore.south, meters(from)], to: [...bore.north, meters(to)], levels: [0], width: 14.4, approach: 5, bare: true, lamps: { every: 3.2, across: 0.36, up: 4.7, color: "#ffae58" } };
});
save(tunnels);
