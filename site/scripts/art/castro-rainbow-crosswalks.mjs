// The four rainbow crosswalks where Castro Street meets 18th Street in San Francisco.
//   BY=your-github-username node --experimental-strip-types site/scripts/art/castro-rainbow-crosswalks.mjs
// Drawn after openly licensed photos, listed in places/us/san-francisco/SOURCES.md.
import { along, paver } from "./paving.mjs";
import { picture, ribbon, roll } from "./ribbon.mjs";

const place = paver("places/us/san-francisco", "castro-rainbow-crosswalks.mjs"), UP = 0.07, PITCH = 0.095, STRIPE = 0.045, HALF = 4.35;
// The middle of the crossing, and the streets that leave it, on the map's roadways of 9 m.
const middle = [-887, -4454], arms = [[-899, -4310], [-882.5, -4511.5], [-790.5, -4446.5], [-985.5, -4461]];
if (!arms.every(([x, y]) => place.scene.roads.some(([, ...v]) => v.some((a, i) => i % 2 === 0 && a === x * 2 && v[i + 1] === y * 2)))) throw new Error("Castro Street or 18th Street has moved on the map. Draw the crosswalks again.");

// From the middle of the crossing outward: the rainbow twice, in thin stripes that run the way people walk.
const colors = [[[146, 74, 142], 5], [[58, 98, 178], 4], [[62, 142, 92], 5], [[236, 208, 62], 4], [[226, 112, 52], 4], [[198, 52, 58], 4]], stripes = [...colors, ...colors].flatMap(([c, n]) => Array(n).fill(c)), LINE = 0.3, GAP = 0.22, WIDE = 2 * (LINE + GAP) + stripes.length * PITCH, FROM = 4.75;
const asphalt = (s, v) => { const g = 0.86 + 0.28 * roll(Math.floor(s * 110), Math.floor(v * 110)); return [66, 67, 70].map((c) => c * g); };
function color(s, v) {
  const u = v - LINE - GAP, one = Math.floor(u / PITCH), worn = roll(Math.floor(s * 45), Math.floor(v * 90) + 7);
  if ((v < LINE || v > WIDE - LINE) && worn > 0.1) return [214, 212, 202].map((c) => c * (0.94 + 0.08 * worn));
  if (stripes[one] && Math.abs(u - (one + 0.5) * PITCH) < STRIPE / 2 && worn > 0.05) return stripes[one].map((c) => c * (0.92 + 0.12 * worn));
  return asphalt(s, v);
}
const look = await picture({ long: 2 * HALF, wide: WIDE, pixels: [1024, 1024], color }), ways = arms.map(([x, y]) => {
  const l = Math.hypot(x - middle[0], y - middle[1]), [e, n] = [(x - middle[0]) / l, (y - middle[1]) / l], o = [middle[0] + e * FROM, middle[1] + n * FROM];
  // From curb to curb, with the way out of the crossing to its right.
  return along([[o[0] - n * HALF, o[1] + e * HALF], [o[0] + n * HALF, o[1] - e * HALF]].reverse());
});
for (const way of ways) { const a = way.at(HALF, 0), b = way.at(HALF, 1); if (Math.hypot(b[0] - middle[0], b[1] - middle[1]) < Math.hypot(a[0] - middle[0], a[1] - middle[1])) throw new Error("A crosswalk is laid the wrong way round."); }
await place.model({
  at: middle, id: "castro-rainbow-crosswalks", name: "Rainbow Crosswalks", building: "w887071009",
  notes: "The four rainbow crosswalks of 2014 at Castro and 18th Street, in thin stripes that go through the rainbow twice. The order of the colors and the number of stripes are from openly licensed photos, the newest of March 2026. The width of the stripes, 4.5 cm, and of the crosswalks, about 5 m between the white lines, is estimated. They are 8.7 m long, because that is how wide the map draws both streets, which is narrower than in reality.",
}, (to) => {
  for (const way of ways) {
    ribbon({ ...to, far: { tri() {} } }, way, look, { from: 0, to: way.long, u0: 0, u1: WIDE, up: UP, across: 3 });
    // From far away, each color is one band, mixed with the asphalt between its stripes.
    let u = LINE + GAP;
    for (const [c, n] of [...colors, ...colors]) {
      const v = u + n * PITCH, hex = "#" + c.map((x, i) => Math.round(x * 0.62 + [66, 67, 70][i] * 0.38).toString(16).padStart(2, "0")).join(""), at = (s, w) => to.put(...way.at(s, w), UP + 0.08);
      for (const [a, b] of [[0, HALF], [HALF, 2 * HALF]]) { to.far.tri(`stone ${hex}`, at(a, u), at(a, v), at(b, v)); to.far.tri(`stone ${hex}`, at(a, u), at(b, v), at(b, u)); }
      u = v;
    }
  }
});
for (const way of ways) for (const u of [1.2, WIDE / 2, WIDE - 1.2]) place.hold(way, 0.6, way.long - 0.6, u, 1.8, UP - 0.01);
place.finish("Rainbow crosswalks at Castro and 18th Street");
