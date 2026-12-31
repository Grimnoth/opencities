/** Half the length of the plain vehicle drawn before the street models load. */
export const MAP_CAR_HALF = 4.5;

/** Half the length and width without mirrors, and the full height, in meters. */
export type Kind = {
  body: "saloon" | "hatchback" | "pickup" | "offroad" | "bus";
  across: number; along: number; long: number; wide: number; tall: number;
  /** From the middle to each axle, and the wheel's radius. */
  front: number; rear: number; wheel: number;
};

const kind = (body: Kind["body"], across: number, along: number, length: number, width: number, height: number, front: number, rear: number, wheel: number): Kind =>
  ({ body, across, along, long: length / 2, wide: width / 2, tall: height * along, front: front * along, rear: rear * along, wheel: wheel * along });

export const KINDS: Kind[] = [
  kind("saloon", 1, 1, 4.68, 1.84, 1.46, 1.41, 1.38, 0.33),
  kind("hatchback", 1, 1.05, 4.4, 1.78, 1.5, 1.3, 1.27, 0.32),
  kind("hatchback", 0.96, 0.95, 3.98, 1.71, 1.5, 1.3, 1.27, 0.32),
  kind("pickup", 1, 1, 5.64, 2, 1.84, 1.78, 1.68, 0.4),
  kind("offroad", 1, 1, 4.7, 1.92, 1.77, 1.42, 1.39, 0.375),
  kind("bus", 1, 1, 11.8, 2.55, 3.2, 3.1, 2.75, 0.48),
];

/** How high each shape is along its middle, from back to front: meters ahead of its middle, then meters up. Measured from the models in `traffic.bin`. */
const TOPS: Record<Kind["body"], [ahead: number, high: number][]> = {
  saloon: [[-2.2, 1.01], [-1.8, 1.1], [-1.2, 1.35], [-0.6, 1.44], [0, 1.45], [0.4, 1.35], [1, 0.98], [1.6, 0.89], [2.2, 0.7]],
  hatchback: [[-2.1, 0.73], [-1.7, 1.4], [-0.7, 1.5], [0.1, 1.48], [0.5, 1.35], [1.1, 0.99], [1.7, 0.87], [2.1, 0.5]],
  pickup: [[-2.6, 0.9], [-1.2, 0.9], [-0.8, 1.67], [0, 1.85], [0.6, 1.8], [1.4, 1.23], [2.2, 1.16], [2.8, 0.89]],
  offroad: [[-2.2, 1.39], [-2, 1.67], [-0.6, 1.76], [0.2, 1.68], [1, 1.16], [1.8, 1.08], [2.2, 0.96]],
  bus: [[-5.8, 3.08], [5.6, 3.08], [5.8, 2.9]],
};
/** How high the top of a vehicle is over the road, by the meters ahead of its middle and to its side. Null beside it. */
export function topOf(kind: Kind, ahead: number, side: number) {
  if (Math.abs(ahead) > kind.long || Math.abs(side) > kind.wide) return null;
  const tops = TOPS[kind.body], z = ahead / kind.along;
  let i = 1;
  while (i < tops.length - 1 && z > tops[i][0]) i++;
  const [a, from] = tops[i - 1], [b, to] = tops[i];
  return (from + (to - from) * Math.max(0, Math.min(1, (z - a) / (b - a)))) * kind.along;
}

/** Jetpack City's typical mix, leaving out trucks and emergency vehicles. */
const STREETS: Record<string, number[]> = {
  us: [270, 370, 100, 170, 35, 14], ca: [260, 370, 140, 150, 25, 14], au: [240, 330, 210, 130, 30, 14],
  mx: [340, 240, 260, 80, 15, 20], br: [300, 220, 370, 50, 5, 20], cn: [440, 330, 150, 8, 7, 20],
  in: [280, 220, 420, 8, 12, 20], jp: [300, 210, 410, 0, 0, 15], "": [270, 260, 380, 6, 9, 20],
};

/** The one map between two cities is the Bay Bridge. */
STREETS.connector = STREETS.us;

/** Leave the draws that put cars and rain on the map alone. */
export function seedOf(index: number, route: number, at: number) {
  let h = Math.imul(index + 1, 73856093) ^ Math.imul(route, 19349663) ^ Math.imul(Math.round(at * 1000), 83492791);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function kindOf(country: string, seed: number, bus: boolean) {
  const mix = STREETS[country] ?? STREETS[""], count = bus ? mix.length : mix.length - 1;
  let sum = 0;
  for (let i = 0; i < count; i++) sum += mix[i];
  let pick = seed * sum, k = 0;
  while (k < count - 1 && (pick -= mix[k]) >= 0) k++;
  return k;
}
