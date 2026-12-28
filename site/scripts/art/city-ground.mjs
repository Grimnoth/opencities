// The City Ground, home of Nottingham Forest beside the Trent: the Trent End, the Brian Clough Stand, the Bridgford Stand with a lower south half, and the Peter Taylor Stand.
// The stands are modern and their design may still be protected, so this is a simple shape: plain walls, roofs and one slope of seats for each stand, without trusses, frames or glass fronts.
// The lines and heights of the roofs come from the Environment Agency's laser scan, and the lines of the walls from OpenStreetMap. Colors are read off openly licensed photos.
// Run with: node site/scripts/art/city-ground.mjs places/gb/nottingham
import { DOWN, ground, UP } from "./football-ground.mjs";
import { put } from "./nottingham-kit.mjs";
import { glb } from "./tools.mjs";

// "Along" runs toward the Bridgford Stand, and "across" toward the river. Meters from the middle of the pitch.
const k = ground({ turn: -23.5 }), { face, strip, field } = k;
const SEAT = "plain #ad2029", GRAY = "metal #aeb4b8", WALL = "metal #c6cacc", BRICK = "brick #92513d", DARK = "plain #34373b";

field(0.12, { long: 103, wide: 67.5, stripes: 16, edge: [4.2, 8] });

/** One stand between the line at its front and the line at its back, with a roof that is `near` high at the front and `far` at the back. */
function stand(front, back, near, far, wall) {
  const up = (line, h) => line.map((p) => [...p, h]), n = front.length - 1, away = (i) => { const [a, b] = [front[i], back[i]]; return [b[0] - a[0], b[1] - a[1], 0]; };
  strip(GRAY, up(front, near), up(back, far), UP); strip(DARK, up(front, near - 0.9), up(back, far - 0.9), DOWN); strip(GRAY, up(front, near), up(front, near - 0.9), (i) => away(i).map((v) => -v));
  strip(wall, up(back, -1.5), up(back, far), away); strip(SEAT, up(front, 0.9), up(back, far - 3.5), UP);
  // Both ends, seen from either side.
  for (const i of [0, n]) for (const s of [1, -1]) { const [x, y] = away(i); face(wall, [[...front[i], -1.5], [...back[i], -1.5], [...back[i], far], [...front[i], near]].map((p, q) => (q === 3 ? [...front[i], 2] : p)), [-y * s, x * s, 0]); }
}
// The Trent End.
stand([[-56, -41.4], [-56, 40.6]], [[-88, -41.4], [-88, 40.6]], 23.2, 22.2, WALL);
// The Brian Clough Stand.
stand([[-55, 37.5], [57, 37.5]], [[-55, 77], [57, 77]], 23, 25.8, WALL);
// The Bridgford Stand. Its south end is lower, so the houses behind it keep their light.
{
  const back = [[57.5, 67], [66, 65.8], [72.5, 63], [79, 57.5], [84.2, 50.7], [86.7, 42], [87.7, 30], [87.8, 18], [87.8, 6], [87.8, -7], [87.8, -14], [87.4, -22], [86.2, -31], [83.5, -38], [80, -43], [73.5, -52]];
  const front = [[57, 38.2], [57, 37.6], [57, 36.8], [57, 35.4], [57, 33], [57, 30], [57, 24], [57, 14], [57, 4], [57, -7], [57, -14], [57, -22], [57, -30], [57.6, -37], [59, -43], [62, -56]];
  stand(front.slice(0, 10), back.slice(0, 10), 18, 16.4, WALL); stand(front.slice(9), back.slice(9), 12.8, 9.6, WALL);
}
// The Peter Taylor Stand, the oldest and lowest.
stand([[-55, -43.4], [-36, -44.8], [-18.4, -45.7], [0, -46], [17, -45.7], [35, -44.5], [52.2, -42.8]], [[-57.6, -67.3], [-36, -70], [-14.5, -71.3], [2, -71.4], [20, -71], [38, -69], [55, -66.1]], 13.2, 10.8, BRICK);
await put(process.argv[2], glb(k.g), {
  id: "city-ground", name: "The City Ground", building: "w24724754", replaces: ["w77810520", "w77810521", "w77810522", "w77810524"], at: [52.939938, -1.132887],
  notes: "A simple shape, because the stands are modern and their design may be protected. The heights of the roofs are measured from the Environment Agency's laser scan, and the lines of the walls are from OpenStreetMap. The colors are read off openly licensed photos on Geograph. The seats are one plain slope, and the red truss, the frames, the curved glass and the floodlight are left out.",
});
