// Where rain turns to snow, and the box of air around the view that both fall in.

/** Rain turns to snow over this many meters above and below the height where it does. */
export const MELT = 120;
/** How far the wind carries rain and snow sideways for each meter they fall. */
export const WIND = 0.12;
/** How large the box is that rain and snow fall in, in meters around someone on foot. The map scales it up with its distance. */
export const BOX = { wide: 1000, high: 320 };

/**
 * How high above the sea rain turns to snow at a latitude, in meters: the yearly mean height where the air is at 0 °C, from Recommendation ITU-R P.839-2.
 * It is 5 km in the tropics, lower toward the poles, and never below the sea.
 */
export const coldAt = (latitude: number) => Math.max(0, latitude > 23 ? 5000 - 75 * (latitude - 23) : latitude < -21 ? 5000 + 100 * (latitude + 21) : 5000);

/** The same height above a map's zero, which is `zero` meters above the sea. It never comes down to the streets near the zero, so whoever chooses rain for a town gets rain. */
export const snowLine = (latitude: number, zero: number) => Math.max(coldAt(latitude) - zero, 2 * MELT);

type Point = { x: number; y: number; z: number };

/** Moves the box of falling rain or snow with the view. `moved` is what the shader takes off each drop's place in the box, so a drop keeps falling where it is while the box goes past it. */
export function fallBox(speed: number) {
  const moved = { x: 0, y: 0, z: 0 }, part = (v: number) => v - Math.floor(v);
  let last: Point | null = null;
  return {
    moved,
    /** `from` is the middle of the box's floor, `size` how many times larger than BOX it is, and `dt` the seconds that passed. */
    step(from: Point, size: number, dt: number) {
      const fell = speed * dt, by = last ?? from;
      moved.x = part(moved.x + ((from.x - by.x) / size - fell * WIND) / BOX.wide);
      moved.y = part(moved.y + ((from.y - by.y) / size + fell) / BOX.high);
      moved.z = part(moved.z + (from.z - by.z) / size / BOX.wide);
      last = { x: from.x, y: from.y, z: from.z };
    },
  };
}

/** Compass steps around a spot. */
const AROUND = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)] as const);

/**
 * How high the floor of the box lies. Near level ground that is the ground. On a summit it is lower, so rain and snow also fall past the edge into the valley, and high in the air the box is around the eye.
 */
export function floorOf(ground: (x: number, z: number) => number, x: number, z: number, eye: number, size: number) {
  let low = ground(x, z);
  for (const far of [0.18, 0.45]) for (const [e, s] of AROUND) low = Math.min(low, ground(x + e * far * BOX.wide * size, z + s * far * BOX.wide * size));
  return Math.max(low, eye - 0.6 * BOX.high * size);
}
