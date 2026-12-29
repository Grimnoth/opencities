// The Columbus Ohio Temple as a few plain sections: the main steps, the tower and the spire, at heights from the public 2021 laser scan and the published height.
// A simple shape on purpose. The outline is OpenStreetMap w244030768.
//   node --experimental-strip-types site/scripts/art/columbus-temple.mjs OUT.glb
import { kit } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { PI, cos, sin } = Math;
if (!out) throw new Error("Say where to save it.");
const k = kit();

// The building is turned 48 degrees. u runs along it to the southeast, v across it to the northeast, and the doors face -v.
const C = cos((-48 * PI) / 180), S = sin((-48 * PI) / 180);
const P = (u, v) => [u * C - v * S, u * S + v * C];
const R = (u0, u1, v0, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];

const STONE = "flood #efebe3", ROOF = "stone #d4d3cf", GLASS = "glass #55666a", DOOR = "glass #4a4033";

/** A plain block with a flat roof. */
function block(u0, u1, v0, v1, low, high) { const r = R(u0, u1, v0, v1); k.prism(STONE, r, low, high, { cap: false }); k.flat(ROOF, r, high); }

// The walls, with plain openings.
const ring = [[-25, -4.8], [-20.8, -4.8], [-20.8, -12], [0.6, -12], [0.6, -17.7], [10.2, -17.7], [10.2, -12.4], [20.8, -12.4], [20.8, -5.8], [22, -5.8], [22, 5.4], [20.8, 5.4], [20.8, 12.9], [-20.8, 12.9], [-20.8, 6.6], [-25, 6.6]];
const windows = { 2: [5.9, 16.4], 6: [5.3], 9: [5.6], 12: [8, 20.8, 33.6], 15: [5.7] };
ring.forEach((a, i) => {
  const b = ring[(i + 1) % ring.length], w = k.wall(STONE, P(...a), P(...b), -4, 7.2);
  for (const u of windows[i] ?? []) for (const d of [-0.86, 0, 0.86]) w.window(u + d, 1.35, 4.6, 0.7, { deep: 0.25, glass: GLASS, frame: STONE, bars: 1, bar: 0.05 });
  if (i === 4) w.window(w.long / 2, 0.05, 4.05, 3.4, { deep: 0.4, glass: DOOR, frame: STONE, bars: 2, bar: 0.09 });
  w.done();
});
k.flat(ROOF, ring.map((p) => P(...p)), 7.2);
// The raised roofs.
block(-19.5, -3, -10, 11, 7.2, 7.5);
block(11.8, 19.5, -10.5, 11, 7.2, 7.4);
block(0.75, 10.05, -17.55, -12.2, 7.2, 7.6);

// The tower and the spire, ending in a plain cap below where the statue stands.
const U = 5.6, V = -0.4, at = (q) => R(U - q, U + q, V - q, V + q);
for (const [wide, low, high] of [[10.4, 7.2, 9.6], [9.6, 9.6, 11.2], [5.2, 11.2, 12.5], [3.3, 12.5, 16.8], [1.8, 16.8, 20.8]]) block(U - wide / 2, U + wide / 2, V - wide / 2, V + wide / 2, low, high);
k.skin(STONE, [[at(0.9), 20.8], [at(0.14), 21.6]]);

k.save(out);
