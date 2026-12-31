// What the scripts for the Bountiful Utah Temple share: where it stands, the level of its entrance, and the holes in the land beside it.
// Spots are [east, north] in meters from AT, the middle of the temple. Heights count from the paving before the doors.
export const AT = [40.882871, -111.846773], SEA = 1554.9;
const { cos, PI, sin } = Math, K = 111320, W = K * cos((AT[0] * PI) / 180);
export const spotted = ([x, y]) => [AT[0] + y / K, AT[1] + x / W].map((v) => Math.round(v * 1e7) / 1e7);
/** The middle of the round drive, and a spot on a circle around it, in degrees counterclockwise from east. */
export const C = [0, 75.8], at = (r, deg, c = C) => [c[0] + r * cos((deg * PI) / 180), c[1] + r * sin((deg * PI) / 180)];
export const arc = (r, a, b, c = C, step = 4) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => at(r, a + ((b - a) * i) / n, c)); };

/** The round court in the middle of the drive goes down to the parking below. */
export const COURT = { r: 6.9, low: -4.3 };
/** The two ramps that curve down to it: from where they leave the drive to their gates, with the angle and the depth at each step. The scan has their depth. */
export const RAMPS = [
  { name: "west", r0: 25.2, r1: 29.6, line: [[159, 0], [146, -1], [133, -2], [120, -2.8], [107, -3.4], [95, -4]] },
  { name: "east", r0: 25.4, r1: 29.8, line: [[-19, 0], [-6, -0.9], [7, -1.7], [19, -2.5], [31, -3.3], [43, -4]] },
];
/** What `pits` in place.json needs, so the map's own ground is cut open there. */
export function pits() {
  const flat = (r, z) => r.map((p) => [...spotted(p), Math.round((SEA + z) * 100) / 100]), ring = Array.from({ length: 24 }, (_, i) => at(COURT.r, i * 15));
  return [
    { name: "Bountiful Utah Temple, the round court", edge: ring.map(spotted), floor: [flat(ring, COURT.low)] },
    ...RAMPS.map(({ name, r0, r1, line }) => ({ name: `Bountiful Utah Temple, the ${name} ramp`, edge: [...line.map(([a]) => at(r0, a)), ...[...line].reverse().map(([a]) => at(r1, a))].map(spotted), floor: line.slice(1).map(([b, zb], i) => { const [a, za] = line[i]; return [[r0, a, za], [r0, b, zb], [r1, b, zb], [r1, a, za]].map(([r, d, z]) => flat([at(r, d)], z)[0]); }) })),
  ];
}
