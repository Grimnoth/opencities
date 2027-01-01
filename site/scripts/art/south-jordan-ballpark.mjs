// The Ballpark at America First Square in Daybreak as a simple shape on purpose: the field, one bank of seats, and plain blocks for the building around it. It is from 2025, so doors, windows, roofs on struts, signs and words are left out.
// The outlines of the field, the seats and the building are OpenStreetMap's. The two floors and the gray of the brick follow an openly licensed photo on Wikimedia Commons, listed in places/us/south-jordan/SOURCES.md. All heights are estimated.
//   node site/scripts/art/south-jordan-ballpark.mjs OUT.glb
import { ShapeUtils, Vector2 } from "three";
import { gon } from "./temple-kit.mjs";
import { site } from "./south-jordan-parts.mjs";

const [out] = process.argv.slice(2), { cos, PI, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/south-jordan-ballpark.mjs OUT.glb");
// The land falls 4 meters from the northwest to the southeast here. The field lies on it, and the building's roofs are level.
const SPOT = [40.549674, -112.022355], p = site({ place: "us/south-jordan", at: SPOT, from: SPOT }), { k, ground } = p, UP = ground(-65, 0), BRICK = "brick #827b75", ROOF = "dull #a3a19c", SEATS = ["paint #56606a", "paint #616b75"], RISER = "concrete #8d8f90", DIRT = "dull #a87450", GRASS = ["dull #5c8443", "dull #64904a"], TRACK = "dull #a5825f", LOW = -5;
// Meters east and north of the model's own spot. The lists below count from [40.5475, -112.022].
const move = (l) => l.map(([x, y]) => [x + 30, y - 242]);
const PITCH = move([[-72.9, 236.7], [-74.7, 238.8], [-76, 241.3], [-76.6, 244], [-76.6, 246.8], [-75.7, 250.1], [-74, 253], [-71.5, 255.4], [-25.6, 283.1], [-14.8, 283], [8, 299.8], [16.8, 298.6], [41.4, 265.6], [41, 260.8], [55.2, 241.8], [50.4, 209.8], [-0.8, 171.8], [-11.8, 173.3], [-24.2, 190.2], [-33.1, 192.7]]);
const INNER = move([[-26.9, 287.8], [-74.3, 259], [-76.7, 256.9], [-78.7, 254.3], [-80.1, 251.4], [-81, 248.3], [-81.2, 245.1], [-80.8, 241.9], [-79.8, 238.8], [-78.2, 235.9], [-37.2, 190]]), OUTER = move([[-39.9, 299.9], [-79.4, 270.9], [-83.4, 268.2], [-86.9, 264.8], [-91.8, 256.5], [-93.2, 251.1], [-93.7, 245.5], [-93.1, 239.9], [-92, 235.7], [-88.1, 227.9], [-56.8, 185.6]]);
const HALL = move([[-44.5, 306.3], [-54.1, 304.4], [-84.9, 297.3], [-89.6, 296.1], [-94.3, 294.4], [-99.2, 292], [-104, 289.1], [-108.3, 285.8], [-113.2, 280.6], [-117.2, 274.8], [-119.9, 269.3], [-121.9, 263.6], [-123.2, 257.6], [-124.2, 250.8], [-124.5, 243.9], [-124, 237.3], [-122.7, 230.8], [-120.7, 224.4], [-118.6, 220.2], [-116, 216.2], [-113.1, 212.7], [-109.9, 209.4], [-106.3, 206.6], [-85, 193.5], [-63.1, 181], [-56.8, 185.6], [-88.1, 227.9], [-90.3, 231.6], [-92, 235.7], [-93.1, 239.9], [-93.7, 245.5], [-93.2, 251.1], [-92.6, 253.9], [-91.8, 256.5], [-89.7, 260.9], [-86.9, 264.8], [-83.4, 268.2], [-79.4, 270.9], [-39.9, 299.9]]);
const WINGS = [[[-106.3, 206.6], [-85, 193.5], [-88.3, 190.5], [-86.6, 188.7], [-91.7, 184.1], [-99, 192.1], [-95.4, 195.7]], [[-54.1, 304.4], [-62.3, 317.8], [-87.8, 302.1], [-84.9, 297.3]]].map(move), TERRACES = [[[-39.9, 299.9], [-26.9, 287.8], [-16, 287.5], [12.4, 308.6], [-24.4, 309]], [[-56.8, 185.6], [-37.2, 190], [-26.9, 187], [-14.4, 169.5], [-16.5, 161.6], [-38.2, 167.4], [-55.5, 186.4]]].map(move);
const area = (r) => ShapeUtils.area(r.map((p) => new Vector2(...p))), round = (r) => (area(r) > 0 ? r : r.slice().reverse());
const sheet = (m, r, z) => { for (const t of ShapeUtils.triangulateShape(r.map((p) => new Vector2(...p)), [])) { const [a, b, c] = t.map((i) => r[i]), up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; k.tri(m, ...(up ? [a, b, c] : [a, c, b]).map((p) => [...p, z])); } };
/** A plain block with a flat roof a little under the top of its walls. */
const block = (m, ring, top, down = 0.6) => { const r = round(ring), i = k.inset(r, 0.35); k.skin(m, [[r, LOW], [r, top], [i, top], [i, top - down]], { cap: false }); sheet(ROOF, r, top - down); };

// The field: mown in bands, with the infield's dirt, its grass, the mound and the four bases.
const HOME = [-32, 1.3], AXIS = (-8.4 * PI) / 180, on = (along, across) => [HOME[0] + along * cos(AXIS) - across * sin(AXIS), HOME[1] + along * sin(AXIS) + across * cos(AXIS)], G = 0.12;
p.area(TRACK, [...move([[-14.8, 283], [-16, 287.5]]), ...INNER, ...move([[-26.9, 187], [-14.4, 169.5], [-11.8, 173.3]])], G - 0.06); p.area(GRASS[0], PITCH, G);
{ const M = on(18.4, 0), fan = [on(0, 0)]; for (let i = 0; i <= 24; i++) { const a = ((i / 24) * 2 - 1) * (PI / 4), c = Math.sqrt(29 ** 2 - (18.4 * sin(a)) ** 2) + 18.4 * cos(a); fan.push(on(c * cos(a), c * sin(a))); } p.area(DIRT, fan, G + 0.05); const q = 19.4; p.area(GRASS[1], [on(4, 0), on(q, -q + 4), on(2 * q - 4, 0), on(q, q - 4)], G + 0.1); p.area(DIRT, gon(...HOME, 4, 24), G + 0.1); const m = ground(...M) + G; k.skin(DIRT, [[gon(...M, 2.7, 20), m - 0.2], [gon(...M, 1, 20), m + 0.35]]); for (const [a, b] of [[0, 0], [q, -q], [2 * q, 0], [q, q]]) { const g = ground(...on(a, b)) + G; k.box("paint #f1f0ea", ...on(a, b), 0.45, 0.45, g, g + 0.2, 36); } }

// The seats: ten steps that climb from the field to the building.
{
  const rows = 10, z = (r, i) => { const g = ground(...INNER[i]) + 0.9; return g + (r / rows) * (UP + 6.5 - g); }, at = (i, r) => INNER[i].map((v, j) => v + ((OUTER[i][j] - v) * r) / rows);
  for (let i = 0; i + 1 < INNER.length; i++) { const quad = (m, a, b, c, d) => k.quad(m, d, c, b, a), j = i + 1; quad(RISER, [...at(j, 0), LOW], [...at(i, 0), LOW], [...at(i, 0), z(0, i)], [...at(j, 0), z(0, j)]); for (let r = 0; r < rows; r++) { quad(SEATS[r % 2], [...at(j, r), z(r + 1, j)], [...at(i, r), z(r + 1, i)], [...at(i, r + 1), z(r + 1, i)], [...at(j, r + 1), z(r + 1, j)]); quad(RISER, [...at(j, r), z(r, j)], [...at(i, r), z(r, i)], [...at(i, r), z(r + 1, i)], [...at(j, r), z(r + 1, j)]); } }
  for (const r of TERRACES) block("concrete #a9a7a1", r, Math.max(...r.map((q) => ground(...q))) + 0.6, 0.05);
}
block(BRICK, HALL, UP + 9.4); for (const r of WINGS) block(BRICK, r, UP + 9.4);
p.save(out);
