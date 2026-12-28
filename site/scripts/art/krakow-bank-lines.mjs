// Lines on the river bank below Wawel Castle, in meters east and north of one spot in Poland's grid. Walls and walks come from OpenStreetMap, and were moved onto the steps that GUGiK's terrain grid shows.
export const E0 = 566800, N0 = 243300;
/** The limestone wall between the lower and the upper walk. The river lies on its left, going north. */
export const RETAINING = [[-24, 8.5], [-29, 14], [-33, 19], [-36.8, 24], [-38.6, 29], [-39.6, 34], [-40.6, 39], [-41, 44], [-40.6, 50], [-39.6, 56], [-38.8, 62], [-38, 81]];
/** The outer face of the brick bastions, going north. */
export const BASTION = [[129, -63], [93, -71], [92, -55], [40, -26], [30, -2], [11, -6], [9, 23], [-11, 29], [-5, 43], [2, 58], [-9, 73], [5, 83], [3, 126]];
/** The nearest spot on a line: how far, `side` -1 on its left and 1 on its right (0 past its ends), the spot, and the way out to the left. */
export function nearest(line, x, y) {
  let best = { d: Infinity };
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = line[i], u = line[i + 1][0] - a, v = line[i + 1][1] - b, l = u * u + v * v, t = ((x - a) * u + (y - b) * v) / l, k = Math.max(0, Math.min(1, t)), at = [a + u * k, b + v * k], d = Math.hypot(x - at[0], y - at[1]);
    if (d < best.d - 1e-9) best = { d, at, out: [-v / Math.sqrt(l), u / Math.sqrt(l)], side: (t < 0 && i === 0) || (t > 1 && i + 2 === line.length) ? 0 : u * (y - b) - v * (x - a) > 0 ? -1 : 1 };
  }
  return best;
}
/** The whole brick wall of the bastions round the south and west of the hill, going north, with the height of its top above the sea. The ground behind it is about 1 m lower. */
export const WALL = [[145, -48, 220.9], [134, -66, 221], [129, -63, 221], [93, -71, 221.3], [92, -55, 221.6], [40, -26, 223.4], [30, -2, 223.7], [11, -6, 223.9], [9, 23, 224], [-11, 29, 224.1], [-5, 43, 224.1], [2, 58, 224.2], [-9, 73, 224.4], [5, 83, 224.4], [3, 126, 224.7], [22, 123, 225.2], [39, 137, 226.5], [61, 168, 227.2], [83, 180, 226.8]];
/** Walks as [width, surface, ...spots]. */
export const WALKS = [
  [4, "asphalt", [74, -257], [24, -149], [20, -140], [3, -96], [-34, 3], [-36, 8], [-37, 11], [-39, 18], [-46, 42], [-47, 50], [-49, 58], [-49, 68], [-49, 75], [-49, 84], [-49, 90], [-50, 96], [-51, 106], [-55, 119], [-60, 129], [-68, 141], [-76, 152], [-82, 158], [-88, 163], [-96, 170]],
  [4, "asphalt", [85, -252], [74, -220], [46, -140], [44, -137], [15, -75], [8, -59], [0, -40], [-3, -33], [-10, -15], [-14, -5], [-18, 4], [-29, 23], [-31, 30], [-33, 37], [-34, 44], [-35, 49], [-34, 74], [-33, 99], [-30, 117], [-39, 132], [-50, 149], [-60, 162]],
  [3, "asphalt", [115, -278], [95, -233], [86, -215], [57, -156], [56, -154], [46, -140]],
  [3.5, "asphalt", [-10, -15], [1, -26], [50, -80], [78, -112], [80, -115], [84, -120], [86, -122], [98, -137], [115, -161], [128, -185]],
  [3, "asphalt", [50, -80], [75, -81], [102, -80], [111, -79], [125, -75], [137, -67]],
  [3, "asphalt", [80, -115], [44, -137]],
  [3, "asphalt", [111, -79], [104, -83], [80, -102], [78, -107], [78, -112]],
  [2.5, "stone", [80, -115], [115, -94], [123, -90]],
  [2.5, "stone", [111, -79], [115, -94]],
  [2.5, "stone", [-30, 117], [-24, 133], [-12, 167]],
  [1.4, "dirt", [-60, 129], [-52, 123], [-38, 102], [-33, 99]],
  [1.4, "dirt", [-16, 136], [3, 126]],
];
/** The paved square below the Dragon's Den, going clockwise, with no corner that points inward. */
export const SQUARE = [[-9, -17], [-4, -6], [4, -5], [12, -8], [19, -20], [18, -32], [9, -37], [1, -28]];
/** The 40 steps from the upper walk to the landing stage. */
export const STEPS = [[41, -138], [27, -147], 40];
