// The pink asphalt of Rua Nova do Carvalho, "Pink Street", in Lisbon.
//   BY=your-github-username node --experimental-strip-types site/scripts/art/lisbon-pink-street.mjs
// Drawn after openly licensed photos, listed in places/pt/lisbon/SOURCES.md.
import { along, paver } from "./paving.mjs";
import { picture, ribbon, roll, wrap } from "./ribbon.mjs";

const place = paver("places/pt/lisbon", "lisbon-pink-street.mjs");
// The part without cars, from Travessa dos Remolares through the arch under Rua do Alecrim to the last house before Travessa do Corpo Santo.
const street = along([[2167.9, -185.9], [2204, -203], [2213.7, -208], [2223, -209.6], [2258, -199.3]]), HALF = 2.7, PINK = 1.9, BAND = 0.45, UP = 0.24;
function pink(s, v) {
  const off = Math.abs(v - HALF);
  if (off < PINK) { const t = 0.95 + 0.1 * roll(Math.floor(s * 60), Math.floor(v * 60)); return [222, 92, 148].map((c) => c * t); }
  if (off < PINK + BAND) return [206, 203, 194];
  const x = s / 0.1, y = v / 0.1, joint = Math.min(wrap(x, 1), wrap(y, 1)) < 0.12;
  return [150, 146, 137].map((c) => c * (joint ? 0.74 : 0.84 + 0.3 * roll(Math.floor(x), Math.floor(y))));
}
const paint = await picture({ long: 4, wide: 2 * HALF, pixels: [480, 648], color: pink, surface: "paint" });
await place.model({
  at: street.at(street.long / 2, 0), id: "pink-street", name: "Pink Street", building: "w96358448",
  notes: "The pink asphalt of Rua Nova do Carvalho. It covers the part without cars on the map, through the arch under Rua do Alecrim. Openly licensed photos show pink on both sides of the arch and under it. The color is from them too. The width of the pink, 3.8 m between two white bands, is estimated from people in them and from the 8 m between the houses. The sidewalks are the map's own. Left out: the white lines across it, which only older photos show, and the umbrellas, terraces, signs and posts.",
}, (to) => ribbon(to, street, paint, { from: 0, to: street.long, u0: -HALF, u1: HALF, up: UP, across: 4, edge: "stone #8b8982", plain: "plain #d6608f" }));
// The ground tilts sideways and along the street, so strips run across it, one behind the other. Each reaches 1.8 m along the street, so it lies lower where the street climbs.
for (let s = 0.6; s < street.long - 0.5; s += 1.2) {
  const [a, b] = [Math.max(0, s - 1), Math.min(street.long, s + 1)], steep = Math.abs(place.up(...street.at(b, 0)) - place.up(...street.at(a, 0))) / (b - a);
  place.hold({ at: (u) => street.at(s, u) }, -HALF + 0.2, HALF - 0.2, 0, 1.8, UP - 1.2 * steep);
}
place.finish("Paving of Pink Street");
